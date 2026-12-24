// Builds one file with the controller and asciinema-player, for pages without a bundler.
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const { dependencies } = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
const player = dependencies["asciinema-player"];

await build({
  absWorkingDir: fileURLToPath(new URL("../", import.meta.url)),
  entryPoints: ["dist/index.js"],
  outfile: "dist/index.min.js",
  bundle: true,
  minify: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  banner: {
    js: `/*! Includes asciinema-player ${player}, © Marcin Kulik, Apache-2.0. See THIRD_PARTY_NOTICES.md. */`,
  },
});
