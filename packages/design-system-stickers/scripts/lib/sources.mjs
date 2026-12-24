// Text of the generated files.

function assetIdentifier(asset) {
  const { componentName } = asset;
  const suffix = asset.type === "emoji" ? "Emoji" : "Sticker";
  return `${componentName[0].toLowerCase()}${componentName.slice(1)}${suffix}`;
}

const assetName = (asset) =>
  `${asset.kind === "animated" ? "Animated" : "Static"}${asset.type === "emoji" ? "Emoji" : "Sticker"}`;
const factoryName = (asset) => `create${assetName(asset)}Component`;
const distinct = (values) => [...new Set(values)].sort();

/** A catalog has one line for each item, so that a change of one item is a change of one line. */
export function catalogFile(pack, assets) {
  const items = assets.map((asset) => JSON.stringify(asset)).join(",\n");
  return `{"version":1,"pack":${JSON.stringify(pack)},"stickers":[\n${items}\n]}\n`;
}

/** One constant for each item, so that a bundler can remove the others. */
export function metadataModule(assets) {
  return assets
    .map((asset) => `export const ${assetIdentifier(asset)} = ${JSON.stringify(asset)};\n`)
    .join("");
}

/** The components of one pack. `runtime` has the functions that make a component from the metadata. */
export function componentModule(slug, assets, runtime) {
  const items = assets.map(
    (asset) =>
      `export const ${asset.componentName} = /* @__PURE__ */ ${factoryName(asset)}(${assetIdentifier(asset)});\n`,
  );
  return [
    `import { ${assets.map(assetIdentifier).join(", ")} } from "../../packs/${slug}.js";\n`,
    `import { ${distinct(assets.map(factoryName)).join(", ")} } from "${runtime(assets[0].type)}";\n\n`,
    ...items,
  ].join("");
}

/**
 * The types of all packs in one file. Each pack is an ambient module, because one declaration file for each pack
 * and framework would double the number of files. Only absolute imports work in an ambient module.
 */
function packTypes(catalogs, specifier, typesFrom, typeName, itemName) {
  const modules = catalogs.map(({ pack, stickers }) => {
    const types = distinct(stickers.map(typeName));
    const items = stickers.map((asset) => `  export const ${itemName(asset)}: ${typeName(asset)};\n`);
    return `declare module "${specifier}/${pack.slug}" {\n  import type { ${types.join(", ")} } from "${typesFrom}";\n${items.join("")}}\n`;
  });
  return modules.join("\n");
}

export function metadataTypes(catalogs, name) {
  return packTypes(
    catalogs,
    `${name}/stickers`,
    name,
    (asset) => `${assetName(asset)}Asset`,
    assetIdentifier,
  );
}

export function componentTypes(catalogs, name, framework) {
  const specifier = `${name}/${framework}`;
  const type = (asset) => `Generated${assetName(asset)}Component`;
  return packTypes(catalogs, specifier, specifier, type, ({ componentName }) => componentName);
}

const runtimeExports = [
  "DEFAULT_STICKER_ASSET_BASE",
  "resolveAnimatedEmoji",
  "resolveAnimatedSticker",
  "resolveStaticEmoji",
  "resolveStickerAsset",
];
const typeExports = [
  "AnimatedEmojiAsset",
  "AnimatedStickerAsset",
  "AnimatedStickerSourceFormat",
  "EmojiAsset",
  "EmojiAssetIndexEntry",
  "StaticEmojiAsset",
  "StaticStickerAsset",
  "StickerAsset",
  "StickerAssetIndexEntry",
  "StickerAssetKind",
  "StickerFiles",
  "StickerPack",
  "StickerPackType",
  "VectorAnimatedStickerAsset",
  "VideoAnimatedStickerAsset",
];

export function rootIndex(packs) {
  return `import type { StickerPack } from "./types.js";\n\nexport { ${runtimeExports.join(", ")} } from "./shared.js";\nexport type { ${typeExports.join(", ")} } from "./types.js";\n\nexport const packs = ${JSON.stringify(packs, undefined, 2)} as const satisfies readonly StickerPack[];\n`;
}

export function thirdPartyNotices(packs) {
  return `# Telegram sticker pack notices\n\nThe sticker and emoji images and animations of these packs are third-party material and are not covered by the cofob.dev License. They remain owned by their respective authors. Preserve these canonical source links when using the assets.\n\n${packs.map((pack) => `- [${pack.title.replaceAll(/\s+/gu, " ")}](${pack.sourceUrl}) — ${pack.stickerCount} ${pack.type === "emoji" ? "emoji" : "stickers"}`).join("\n")}\n`;
}
