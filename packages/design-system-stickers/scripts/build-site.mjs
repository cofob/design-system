// Writes the files of the bucket that are not media to .cache/site: the catalog page and the indexes for the
// design system components. The upload script runs it.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { build } from "esbuild";

import { describeCatalog, readDescriptions } from "./lib/descriptions.mjs";
import { componentIndexes } from "./lib/component-indexes.mjs";
import { searchIndexes } from "./lib/search-indexes.mjs";

const BASE_URL = "https://sticks.cfb.wtf";
const root = fileURLToPath(new URL("../", import.meta.url));
const source = path.join(root, "site");
const generated = path.join(root, "src", "generated");

const readJson = async (file) => JSON.parse(await readFile(file, "utf8"));

async function bundle(entry, loader = {}) {
  const { outputFiles } = await build({
    entryPoints: [path.join(source, entry)],
    bundle: true,
    minify: true,
    write: false,
    format: "esm",
    target: "es2022",
    loader,
    logLevel: "warning",
  });
  return outputFiles[0].text;
}

/** The page has its styles, font, script, and list of packs inline. It loads only media and the items of a pack. */
export async function renderPage(packs) {
  const [template, styles, script] = await Promise.all([
    readFile(path.join(source, "index.html"), "utf8"),
    bundle("style.css", { ".woff2": "dataurl" }),
    bundle("main.js"),
  ]);
  const parts = {
    "/* styles */": styles.replaceAll("</style", "<\\/style"),
    "/* script */": script.replaceAll("</script", "<\\/script"),
    "/* packs */": JSON.stringify(packs).replaceAll("<", "\\u003c"),
  };
  return template.replace(/\/\* (?:styles|script|packs) \*\//gu, (marker) => parts[marker]);
}

const stickersWith = (catalogs, tag) =>
  catalogs.flatMap(({ stickers }) => stickers).filter((asset) => asset[tag]).length;

/** Fills the counts and the examples, so that the text always matches the data. */
export async function renderLlms(catalogs, indexes) {
  const { items } = indexes.get("search/items.json");
  const code = (value) => JSON.stringify(value, undefined, 2);
  const [{ pack, stickers }] = catalogs;
  const itemsPath = `design-system/packs/${pack.slug}.json`;
  const values = {
    packs: catalogs.length,
    items: items.length,
    animated: items.filter(([, , , , animation]) => animation).length,
    emoji: indexes.get("search/emoji.json").emoji.length,
    nsfw: stickersWith(catalogs, "nsfw"),
    meta: stickersWith(catalogs, "meta"),
    pack: code(pack),
    catalogItem: code(stickers[0]),
    componentPack: code(indexes.get("design-system/index.json").packs[0]),
    componentItem: code(indexes.get(itemsPath).items[0]),
    searchItem: JSON.stringify(items[0]),
    searchEmoji: code(indexes.get("search/emoji.json").emoji[0]),
  };
  const template = await readFile(path.join(source, "llms.txt"), "utf8");
  return template.replace(/\{\{(\w+)\}\}/gu, (marker, name) => {
    if (!(name in values)) throw new Error(`llms.txt has an unknown value: ${marker}`);
    return String(values[name]);
  });
}

/** The items in `exclude` are not in any file, for example `pack/001`. */
export async function buildSite(output = path.join(root, ".cache", "site"), exclude = []) {
  const { packs } = await readJson(path.join(generated, "index.json"));
  const described = await Promise.all(
    packs.map(async ({ slug, catalogPath }) =>
      describeCatalog(
        await readJson(path.join(generated, "catalogs", catalogPath)),
        await readDescriptions(root, slug),
      ),
    ),
  );
  for (const catalog of described) {
    // The inline SVG is only for the npm package. The host has it as a file.
    catalog.stickers = catalog.stickers
      .filter(({ id }) => !exclude.includes(id))
      .map((item) => ({ ...item, skeletonSvg: undefined }));
    catalog.pack.stickerCount = catalog.stickers.length;
  }
  const catalogs = described.filter(({ stickers }) => stickers.length > 0);
  const indexes = new Map([...componentIndexes(catalogs, BASE_URL), ...searchIndexes(catalogs)]);
  await rm(output, { force: true, recursive: true });
  await mkdir(path.join(output, "design-system", "packs"), { recursive: true });
  await mkdir(path.join(output, "catalogs"));
  await mkdir(path.join(output, "search"));
  for (const [file, content] of indexes) await writeFile(path.join(output, file), JSON.stringify(content));
  for (const catalog of catalogs) {
    await writeFile(path.join(output, "catalogs", catalog.pack.catalogPath), JSON.stringify(catalog));
  }
  // A pack without public items replaces its old files in the bucket with empty lists. No index names it.
  const empty = described.filter(({ stickers }) => stickers.length === 0).map(({ pack }) => pack);
  for (const { slug, catalogPath } of empty) {
    await writeFile(
      path.join(output, "catalogs", catalogPath),
      JSON.stringify({ version: 1, pack: { slug }, stickers: [] }),
    );
    await writeFile(
      path.join(output, "design-system", "packs", `${slug}.json`),
      JSON.stringify({ version: 1, pack: { slug }, items: [] }),
    );
  }
  await writeFile(
    path.join(output, "catalogs", "index.json"),
    JSON.stringify({ version: 1, packs: catalogs.map(({ pack }) => pack) }),
  );
  await writeFile(path.join(output, "llms.txt"), await renderLlms(catalogs, indexes));
  await writeFile(
    path.join(output, "index.html"),
    await renderPage(indexes.get("design-system/index.json").packs),
  );
  return {
    output,
    catalogs: described.map(({ pack }) => `catalogs/${pack.catalogPath}`),
    indexes: [
      ...indexes.keys(),
      ...empty.map(({ slug }) => `design-system/packs/${slug}.json`),
      "catalogs/index.json",
    ],
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { output } = await buildSite();
  process.stdout.write(`The page and the indexes are in ${output}.\n`);
}
