// Writes the modules and types of all packs to dist. Runs after the compilers.
import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { descriptionKey, readDescriptions } from "./lib/descriptions.mjs";
import { componentModule, componentTypes, metadataModule, metadataTypes } from "./lib/sources.mjs";

const root = new URL("../", import.meta.url);
const dist = new URL("dist/", root);
const readJson = async (file) => JSON.parse(await readFile(new URL(file, root), "utf8"));

const { name } = await readJson("package.json");
const { packs } = await readJson("src/generated/index.json");
const catalogs = await Promise.all(
  packs.map(async ({ slug, catalogPath }) => {
    const { pack, stickers } = await readJson(`src/generated/catalogs/${catalogPath}`);
    const descriptions = await readDescriptions(fileURLToPath(root), slug);
    // Items with the mark review are not on the media host.
    return { pack, stickers: stickers.filter((item) => !descriptions[descriptionKey(item)]?.review) };
  }),
);
const runtimes = {
  react: (type) => (type === "emoji" ? "../../react-emoji-runtime.js" : "../../react-runtime.js"),
  svelte: () => "../runtime.js",
};

await mkdir(new URL("packs/", dist), { recursive: true });
for (const { pack, stickers } of catalogs) {
  await writeFile(new URL(`packs/${pack.slug}.js`, dist), metadataModule(stickers));
}
await writeFile(new URL("packs.d.ts", dist), metadataTypes(catalogs, name));

for (const [framework, runtime] of Object.entries(runtimes)) {
  const directory = new URL(`${framework}/`, dist);
  await mkdir(new URL("packs/", directory), { recursive: true });
  for (const { pack, stickers } of catalogs) {
    await writeFile(
      new URL(`packs/${pack.slug}.js`, directory),
      componentModule(pack.slug, stickers, runtime),
    );
  }
  await writeFile(new URL("packs.d.ts", directory), componentTypes(catalogs, name, framework));
  const exports = (specifier) => packs.map(({ slug }) => `export * from "${specifier(slug)}";\n`).join("");
  await appendFile(
    new URL("index.js", directory),
    exports((slug) => `./packs/${slug}.js`),
  );
  const types = new URL("index.d.ts", directory);
  const reference = '/// <reference path="./packs.d.ts" />\n';
  await writeFile(
    types,
    `${reference}${await readFile(types, "utf8")}${exports((slug) => `${name}/${framework}/${slug}`)}`,
  );
}
