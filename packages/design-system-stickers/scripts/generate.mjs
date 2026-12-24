// Converts packs that tools/telegram-import downloaded to .cache/telegram.
//
//   node scripts/generate.mjs --pack animated-chris --pack ph-silver
//   node scripts/generate.mjs --index    only rebuild the entrypoints from the catalogs
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import { generatePack, validatePacks, writeIndexes } from "./lib/generator.mjs";
import { assertFfmpeg } from "./lib/media.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const options = { root, cacheRoot: path.join(root, ".cache", "telegram") };

async function main() {
  const { values } = parseArgs({
    options: { pack: { type: "string", multiple: true, default: [] }, index: { type: "boolean" } },
  });
  if (values.pack.length === 0 && !values.index) throw new Error("Select packs with --pack <slug>.");

  const packs = validatePacks(JSON.parse(await readFile(new URL("packs.json", import.meta.url), "utf8")));
  const selected = values.pack.map((slug) => {
    const pack = packs.find((candidate) => candidate.slug === slug);
    if (!pack) throw new Error(`${slug} is not in scripts/packs.json.`);
    return pack;
  });
  if (selected.length > 0) assertFfmpeg();

  const failures = [];
  for (const pack of selected) {
    try {
      process.stdout.write(`${pack.slug}: ${await generatePack(pack, options)} items\n`);
    } catch (error) {
      failures.push(`${pack.slug}: ${error.message}`);
    }
  }
  process.stdout.write(`${await writeIndexes(packs, options)} components in the package.\n`);
  if (failures.length > 0) throw new Error(`Failed packs:\n${failures.join("\n")}`);
}

main().catch((error) => {
  process.stderr.write(`generate: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
