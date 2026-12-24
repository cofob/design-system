import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import {
  LIMITS,
  buildPackage,
  cdnPath,
  renderHeaders,
  renderRedirects,
  stableVersions,
  versionAliases,
} from "../apps/showroom/integrations/cdn.mjs";

test("sort versions by number and skip prereleases", () => {
  assert.deepEqual(stableVersions(["0.10.0", "0.0.0-stage", "0.9.1", "1.0.0-beta.1"]), ["0.9.1", "0.10.0"]);
});

test("aliases point to the newest matching version", () => {
  assert.deepEqual(
    Object.fromEntries(versionAliases(["0.10.0", "0.9.0", "0.9.2", "1.0.0", "2.0.0-beta.1"])),
    {
      latest: "1.0.0",
      0: "0.10.0",
      0.9: "0.9.2",
      "0.10": "0.10.0",
      1: "1.0.0",
      "1.0": "1.0.0",
    },
  );
});

test("select the public files of each package", () => {
  assert.equal(cdnPath("css", "dist/index.css"), "index.css");
  assert.equal(cdnPath("css", "dist/fonts/Manrope.woff2"), "fonts/Manrope.woff2");
  assert.equal(cdnPath("css", "dist/internal/dom.js"), "internal/dom.js");
  assert.equal(cdnPath("css", "LICENSES/OFL-1.1.txt"), "LICENSES/OFL-1.1.txt");
  for (const file of ["dist/index.d.ts", "dist/index.d.ts.map", "src/styles/index.css", "package.json"]) {
    assert.equal(cdnPath("css", file), undefined);
  }
  assert.equal(cdnPath("asciinema-player", "dist/index.min.js"), "index.min.js");
  assert.equal(cdnPath("asciinema-player", "dist/index.js"), undefined);
  assert.equal(cdnPath("asciinema-player", "dist/react/index.js"), undefined);
  assert.equal(cdnPath("asciinema-player", "THIRD_PARTY_NOTICES.md"), "THIRD_PARTY_NOTICES.md");
});

test("cache exact versions and redirect aliases", () => {
  const published = { css: ["0.5.0", "0.6.0"], "asciinema-player": ["0.5.0"] };
  const headers = renderHeaders(published);
  assert.deepEqual(headers.match(/^\/.+$/gm), ["/cdn/:package/0.5.0/*", "/cdn/:package/0.6.0/*"]);
  assert.match(headers, /^ {2}Cache-Control: public, max-age=31536000, immutable$/m);
  assert.deepEqual(renderRedirects(published).trim().split("\n"), [
    "/cdn/css/latest/* /cdn/css/0.6.0/:splat 302",
    "/cdn/css/0/* /cdn/css/0.6.0/:splat 302",
    "/cdn/css/0.5/* /cdn/css/0.5.0/:splat 302",
    "/cdn/css/0.6/* /cdn/css/0.6.0/:splat 302",
    "/cdn/asciinema-player/latest/* /cdn/asciinema-player/0.5.0/:splat 302",
    "/cdn/asciinema-player/0/* /cdn/asciinema-player/0.5.0/:splat 302",
    "/cdn/asciinema-player/0.5/* /cdn/asciinema-player/0.5.0/:splat 302",
  ]);
});

test("stop above the limits of Cloudflare Pages", () => {
  const css = Array.from({ length: LIMITS.headers + 1 }, (_, minor) => `0.${minor}.0`);
  assert.throws(() => renderHeaders({ css }), /101 headers/);
  assert.throws(() => renderRedirects({ css }), /103 redirects/);
});

async function createArchive(directory, name, css) {
  const source = path.join(directory, name, "package");
  await mkdir(path.join(source, "dist"), { recursive: true });
  await writeFile(path.join(source, "dist", "index.css"), css);
  await writeFile(path.join(source, "package.json"), "{}");
  const archive = path.join(directory, `${name}.tgz`);
  assert.equal(spawnSync("tar", ["-czf", archive, "-C", path.dirname(source), "package"]).status, 0);
  return archive;
}

async function setup(t) {
  const directory = await mkdtemp(path.join(tmpdir(), "cofob-cdn-test-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const [work, output] = [path.join(directory, "work"), path.join(directory, "output")];
  await mkdir(work);
  const content = await readFile(await createArchive(directory, "published", "published"));
  const integrity = `sha512-${createHash("sha512").update(content).digest("base64")}`;
  const registry = (dist) => async (url) =>
    url.endsWith(".tgz")
      ? new Response(content)
      : Response.json({
          versions: {
            "0.0.0-stage": {},
            "0.5.0": { dist: { tarball: "https://npm.test/css.tgz", ...dist } },
          },
        });
  const pack = () => createArchive(directory, "local", "local");
  const css = (version) => readFile(path.join(output, "cdn/css", version, "index.css"), "utf8");
  return { work, output, integrity, registry, pack, css };
}

test("use npm for published versions, and the local build only for a new version", async (t) => {
  const { work, output, integrity, registry, pack, css } = await setup(t);
  const request = registry({ integrity });
  const same = { request, pack, workspaceVersion: async () => "0.5.0" };
  assert.deepEqual(await buildPackage("css", output, work, same), ["0.5.0"]);
  assert.equal(await css("0.5.0"), "published");
  assert.deepEqual(await readdir(path.join(output, "cdn/css/0.5.0")), ["index.css"]);

  const next = { ...same, workspaceVersion: async () => "0.6.0" };
  assert.deepEqual(await buildPackage("css", output, work, next), ["0.5.0", "0.6.0"]);
  assert.equal(await css("0.5.0"), "published");
  assert.equal(await css("0.6.0"), "local");
});

test("stop if an archive is wrong or npm is not available", async (t) => {
  const { work, output, registry, pack } = await setup(t);
  const options = { pack, workspaceVersion: async () => "0.5.0" };
  for (const integrity of ["sha512-wrong", undefined]) {
    const request = registry({ integrity });
    await assert.rejects(
      buildPackage("css", output, work, { ...options, request }),
      /css@0\.5\.0.*integrity/,
    );
  }
  let calls = 0;
  const unavailable = async () => {
    calls += 1;
    return new Response("", { status: 503 });
  };
  await assert.rejects(buildPackage("css", output, work, { ...options, request: unavailable }), /status 503/);
  assert.equal(calls, 3);
});
