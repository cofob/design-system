#!/usr/bin/env node

import path from "node:path";
import { parseArgs } from "node:util";

import { copyStickers } from "./copy.js";

const HELP = `Usage:
  cf-stickers copy --out-dir <directory> [--pack <slug>]...

Downloads the media files to host them on your own site. Without --pack it
downloads all packs. Pass the public URL of the directory to the components
as assetBaseUrl.
`;

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: "boolean" },
      "out-dir": { type: "string" },
      pack: { type: "string", multiple: true },
    },
  });
  if (values.help || positionals.length === 0) {
    process.stdout.write(HELP);
    return;
  }
  if (positionals.length !== 1 || positionals[0] !== "copy") {
    throw new Error(`Expected \`cf-stickers copy\`.\n\n${HELP}`);
  }
  if (!values["out-dir"]) throw new Error("--out-dir is required.");
  const outputDir = path.resolve(values["out-dir"]);
  const count = await copyStickers({ outputDir, ...(values.pack && { packs: values.pack }) });
  process.stdout.write(`${count} files are in ${outputDir}.\n`);
}

main().catch((error: unknown) => {
  process.stderr.write(`cf-stickers: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
