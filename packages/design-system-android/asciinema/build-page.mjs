// Builds the page of the web view for Android and Apple from page/ and from the web player of this repository. Run
// `npm ci` first.
//
//   node packages/design-system-android/asciinema/build-page.mjs [--check]
//
// --check   change nothing, and fail if a file is out of date
import { readFile, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const { version } = JSON.parse(
  await readFile(new URL("../../../node_modules/asciinema-player/package.json", import.meta.url), "utf8"),
);
const folders = [
  "src/main/assets/cofob-asciinema/",
  "../../design-system-apple/Sources/CofobAsciinema/Page/",
].map((folder) => fileURLToPath(new URL(folder, import.meta.url)));
const notice = `/*! Includes asciinema-player ${version}, © Marcin Kulik, Apache-2.0. */`;

const { outputFiles } = await build({
  absWorkingDir: fileURLToPath(new URL("page/", import.meta.url)),
  entryPoints: ["index.html", "player.css", "player.js"],
  outdir: folders[0],
  loader: { ".html": "copy" },
  bundle: true,
  minify: true,
  format: "esm",
  target: "chrome111",
  banner: { css: notice, js: notice },
  write: false,
});

const outdated = [];
const files = outputFiles.flatMap(({ path, contents }) =>
  folders.map((folder) => ({ path: join(folder, basename(path)), contents })),
);
for (const { path, contents } of files) {
  if ((await readFile(path).catch(() => null))?.equals(contents)) continue;
  outdated.push(path);
  if (!process.argv.includes("--check")) await writeFile(path, contents);
}
if (outdated.length > 0 && process.argv.includes("--check")) {
  console.error(`Out of date, run build-page.mjs:\n${outdated.join("\n")}`);
  process.exitCode = 1;
}
