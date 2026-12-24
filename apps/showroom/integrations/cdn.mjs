import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { preparePackage } from "../../../scripts/publish-npm.mjs";

const REGISTRY = "https://registry.npmjs.org/";
const repository = fileURLToPath(new URL("../../../", import.meta.url));

/** Limits of Cloudflare Pages. Pages ignores the rules above the limit and rejects a deployment with more files. */
export const LIMITS = { headers: 100, redirects: 100, files: 20_000 };

const licenses = /^(?:LICENSE|THIRD_PARTY_NOTICES\.md|LICENSES\/.+)$/;

/** For each package, the public path of a file in the npm archive, or undefined if the CDN does not have the file. */
const packages = {
  css: (file) => (/\.d\.ts(?:\.map)?$/.test(file) ? undefined : file.match(/^dist\/(.+)$/)?.[1]),
  "asciinema-player": (file) => file.match(/^dist\/(styles\.css|index\.min\.js)$/)?.[1],
};

export function cdnPath(name, file) {
  return licenses.test(file) ? file : packages[name](file);
}

const compareVersions = (left, right) => {
  const [a, b] = [left, right].map((version) => version.split(".").map(Number));
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
};

/** Stable versions, the oldest first. */
export function stableVersions(versions) {
  return versions.filter((version) => /^\d+\.\d+\.\d+$/.test(version)).toSorted(compareVersions);
}

/** Maps `latest`, each major, and each major.minor to its newest version. */
export function versionAliases(versions) {
  const aliases = new Map();
  for (const version of stableVersions(versions)) {
    const [major, minor] = version.split(".");
    for (const alias of ["latest", major, `${major}.${minor}`]) aliases.set(alias, version);
  }
  return aliases;
}

function assertLimit(name, count) {
  if (count > LIMITS[name]) {
    throw new Error(`The CDN needs ${count} ${name}, and Cloudflare Pages allows ${LIMITS[name]}.`);
  }
}

/** `published` maps each package name to its versions. */
export function renderHeaders(published) {
  const versions = stableVersions([...new Set(Object.values(published).flat())]);
  assertLimit("headers", versions.length);
  return versions
    .map((version) => `/cdn/:package/${version}/*\n  Cache-Control: public, max-age=31536000, immutable\n`)
    .join("\n");
}

export function renderRedirects(published) {
  const lines = Object.entries(published).flatMap(([name, versions]) =>
    [...versionAliases(versions)].map(
      ([alias, version]) => `/cdn/${name}/${alias}/* /cdn/${name}/${version}/:splat 302`,
    ),
  );
  assertLimit("redirects", lines.length);
  return `${lines.join("\n")}\n`;
}

async function download(url, request, attempts = 3) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await request(url, { signal: AbortSignal.timeout(60_000) });
      if (!response.ok) throw new Error(`status ${response.status}`);
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      if (attempt >= attempts)
        throw new Error(`Could not download ${url}: ${error.message}`, { cause: error });
    }
  }
}

export function assertIntegrity(name, archive, integrity) {
  const actual = `sha512-${createHash("sha512").update(archive).digest("base64")}`;
  if (!integrity?.split(/\s+/).includes(actual)) {
    throw new Error(`${name}: the archive does not match its npm integrity`);
  }
}

async function copyArchive(name, archive, target, work) {
  const directory = await mkdtemp(path.join(work, "archive-"));
  const { status, stderr, error } = spawnSync("tar", ["-xzf", archive, "-C", directory], {
    encoding: "utf8",
  });
  if (error || status !== 0) throw error ?? new Error(stderr);
  const source = path.join(directory, "package");
  let count = 0;
  for (const entry of await readdir(source, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const from = path.join(entry.parentPath, entry.name);
    const file = cdnPath(name, path.relative(source, from).replaceAll(path.sep, "/"));
    if (!file) continue;
    const to = path.join(target, file);
    await mkdir(path.dirname(to), { recursive: true });
    await copyFile(from, to);
    count += 1;
  }
  if (count === 0) throw new Error(`${path.basename(archive)} has no files for the CDN`);
}

/** Packs the local build of a version that npm does not have yet. */
async function packWorkspace(name, work) {
  const destination = await mkdtemp(path.join(work, "local-"));
  return (await preparePackage(path.join(repository, "packages", `design-system-${name}`), destination))
    .archive;
}

async function readWorkspaceVersion(name) {
  const file = path.join(repository, "packages", `design-system-${name}`, "package.json");
  return JSON.parse(await readFile(file, "utf8")).version;
}

/**
 * Writes all versions of one package to `<output>/cdn/<name>/` and returns their numbers.
 *
 * Published versions come from npm. In a release commit, npm does not have the new version yet, because Cloudflare
 * builds the site while the release workflow publishes. Then the local build of the same commit is used.
 */
export async function buildPackage(
  name,
  output,
  work,
  { request = fetch, workspaceVersion = readWorkspaceVersion, pack = packWorkspace } = {},
) {
  const url = `${REGISTRY}${encodeURIComponent(`@cofob2/design-system-${name}`)}`;
  const { versions: manifests } = JSON.parse((await download(url, request)).toString("utf8"));
  const versions = stableVersions(Object.keys(manifests));
  const target = (version) => path.join(output, "cdn", name, version);

  for (const version of versions) {
    const { tarball, integrity } = manifests[version].dist;
    const content = await download(tarball, request);
    assertIntegrity(`${name}@${version}`, content, integrity);
    const archive = path.join(work, `${name}-${version}.tgz`);
    await writeFile(archive, content);
    await copyArchive(name, archive, target(version), work);
  }

  const local = await workspaceVersion(name);
  if (stableVersions([local]).length > 0 && !versions.includes(local)) {
    await copyArchive(name, await pack(name, work), target(local), work);
    versions.push(local);
  }
  return stableVersions(versions);
}

/** Serves the published packages at /cdn/<package>/<version>/. Must be the last integration: it counts all files. */
export default function cdn() {
  return {
    name: "cofob-cdn",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const output = fileURLToPath(dir);
        const work = await mkdtemp(path.join(tmpdir(), "cofob-cdn-"));
        try {
          const published = Object.fromEntries(
            await Promise.all(
              Object.keys(packages).map(async (name) => [name, await buildPackage(name, output, work)]),
            ),
          );
          await writeFile(path.join(output, "_headers"), renderHeaders(published));
          await writeFile(path.join(output, "_redirects"), renderRedirects(published));
          const entries = await readdir(output, { recursive: true, withFileTypes: true });
          assertLimit("files", entries.filter((entry) => entry.isFile()).length);
          for (const [name, versions] of Object.entries(published))
            logger.info(`${name}: ${versions.join(", ")}`);
        } finally {
          await rm(work, { recursive: true, force: true });
        }
      },
    },
  };
}
