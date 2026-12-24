import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { convertTgs } from "@cofob/design-system-assets";

import { renderVideoFirstFrameWebp } from "../video-first-frame.mjs";
import { animatedWebp, flattenJpeg, inspectVideo, normalizeVideo, optimizeStatic } from "./media.mjs";
import { catalogFile, rootIndex, thirdPartyNotices } from "./sources.mjs";

const SIZES = { sticker: 192, emoji: 100 };
const CONCURRENCY = 3;

const json = (value) => `${JSON.stringify(value, undefined, 2)}\n`;
const sha256 = (value) => createHash("sha256").update(value).digest("hex");

async function readJson(filename) {
  try {
    return JSON.parse(await readFile(filename, "utf8"));
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return undefined;
    throw error;
  }
}

/** Rejects a pack list that would overwrite other packs or generate invalid identifiers. */
export function validatePacks(packs) {
  const seen = { key: new Set(), slug: new Set(), componentPrefix: new Set() };
  for (const pack of packs) {
    if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/u.test(pack.slug)) throw new Error(`Invalid slug: ${pack.slug}`);
    // The public host has the list of all packs at catalogs/index.json.
    if (pack.slug === "index") throw new Error("The slug index is reserved for the list of packs.");
    if (!/^[A-Z][A-Za-z0-9]*$/u.test(pack.componentPrefix)) {
      throw new Error(`Invalid component prefix: ${pack.componentPrefix}`);
    }
    if (!(pack.type in SIZES)) throw new Error(`${pack.slug} has an unknown type: ${pack.type}`);
    for (const [field, values] of Object.entries(seen)) {
      const value = pack[field].toLowerCase();
      if (values.has(value)) throw new Error(`Two packs have the same ${field}: ${pack[field]}`);
      values.add(value);
    }
  }
  return packs;
}

/** The part of an asset ID and component name that identifies the item in its pack. */
export function itemPositions(pack, items) {
  if (pack.naming !== "codepoint") return items.map((_, index) => String(index + 1).padStart(3, "0"));
  const used = new Map();
  return items.map(({ emoji }, index) => {
    const codepoints = [...emoji].map((character) => character.codePointAt(0).toString(16));
    const name = codepoints.filter((codepoint) => codepoint !== "fe0f").join("_");
    if (!name) throw new Error(`${pack.slug} item ${index + 1} has no emoji for its name.`);
    const count = (used.get(name) ?? 0) + 1;
    used.set(name, count);
    return count === 1 ? name : `${name}_v${count}`;
  });
}

async function convertItem(pack, source, item, position, index, sourceRoot, stage) {
  const size = SIZES[pack.type];
  if (!/^[\w-]+\.(?:tgs|webm|webp)$/u.test(item.file)) throw new Error(`Unsafe file name: ${item.file}`);
  const input = path.join(sourceRoot, item.file);
  const id = `${pack.slug}/${position}`;
  const base = {
    id,
    index: index + 1,
    componentName: `${pack.componentPrefix}${position}`,
    emoji: item.emoji,
    pack: pack.key,
    packTitle: source.title,
    sourceUrl: source.sourceUrl,
    width: size,
    height: size,
    ...(pack.type === "emoji" && {
      type: "emoji",
      ...(source.type === "emoji" && !source.system && { customEmojiId: item.id }),
      needsRepainting: item.needsRepainting,
    }),
  };

  const publish = async (content, name, extension) => {
    const hash = sha256(content);
    const filename = `${name}.${hash.slice(0, 12)}.${extension}`;
    await writeFile(path.join(stage, "assets", filename), content);
    return { hash, assetPath: `${pack.slug}/${filename}` };
  };

  const original = (await publish(await readFile(input), `${position}.original`, item.format)).assetPath;
  // A single-color emoji gets its color from the text, which a JPEG on white cannot show.
  const jpeg = async (still) =>
    base.needsRepainting ? {} : { jpg: (await publish(await flattenJpeg(still), position, "jpg")).assetPath };

  if (item.format === "webp") {
    const content = await optimizeStatic(await readFile(input), size);
    const { hash, assetPath } = await publish(content, position, "webp");
    const files = { original, webp: assetPath, ...(await jpeg(content)) };
    return { ...base, kind: "static", mediaType: "image/webp", assetPath, files, sha256: hash };
  }

  const work = path.join(stage, "work", position);
  await mkdir(work, { recursive: true });
  let converted;
  let media;
  let skeletonSvg;
  if (item.format === "tgs") {
    const manifest = await convertTgs({
      input,
      outputDir: work,
      name: position,
      size,
      allowLegacyFps: true,
    });
    converted = path.join(work, path.basename(manifest.sticker.src));
    media = manifest.media;
    skeletonSvg = manifest.sticker.skeletonSvg;
  } else if (item.format === "webm") {
    converted = path.join(work, "normalized.webm");
    await normalizeVideo(input, converted, size);
    media = inspectVideo(converted);
    if (media.width !== size || media.height !== size) {
      throw new Error(`${id} normalized to ${media.width}×${media.height}; expected ${size}×${size}.`);
    }
  } else {
    throw new Error(`${id} has an unsupported format: ${item.format}`);
  }

  const { hash, assetPath } = await publish(await readFile(converted), position, "webm");
  const still = await renderVideoFirstFrameWebp(converted, size);
  const firstFrame = await publish(still, `${position}.first-frame`, "webp");
  const animation = path.join(work, "animated.webp");
  await animatedWebp(converted, animation);
  const files = {
    original,
    webm: assetPath,
    animatedWebp: (await publish(await readFile(animation), `${position}.animated`, "webp")).assetPath,
    webp: firstFrame.assetPath,
    ...(await jpeg(still)),
    ...(skeletonSvg && {
      svg: (await publish(skeletonSvg, `${position}.first-frame`, "svg")).assetPath,
    }),
  };
  const animated = {
    ...base,
    kind: "animated",
    mediaType: "video/webm",
    sourceFormat: item.format === "tgs" ? "tgs" : "video",
    assetPath,
    files,
  };
  const timing = { fps: media.fps, frameCount: media.frameCount, duration: media.duration, sha256: hash };
  // Emoji repeat many times in a text, so their first frame is a cached file and not inline SVG.
  if (skeletonSvg && pack.type === "sticker") return { ...animated, skeletonSvg, ...timing };
  return { ...animated, firstFrameAssetPath: firstFrame.assetPath, ...timing };
}

async function convertAll(items, convert) {
  const results = new Array(items.length);
  let cursor = 0;
  let failure;
  // Every worker must finish before the caller removes the stage directory.
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (cursor < items.length && !failure) {
        const index = cursor;
        cursor += 1;
        try {
          results[index] = await convert(items[index], index);
        } catch (error) {
          failure ??= new Error(`Item ${index + 1}: ${error instanceof Error ? error.message : error}`, {
            cause: error,
          });
        }
      }
    }),
  );
  if (failure) throw failure;
  return results;
}

function layout(root) {
  const generated = path.join(root, "src", "generated");
  return {
    assets: (slug) => path.join(root, "assets", slug),
    index: path.join(generated, "index.json"),
    catalog: (slug) => path.join(generated, "catalogs", `${slug}.json`),
  };
}

async function replaceDirectory(staged, destination) {
  await rm(destination, { force: true, recursive: true });
  await mkdir(path.dirname(destination), { recursive: true });
  await rename(staged, destination);
}

/** Converts one downloaded pack and replaces its generated files. */
export async function generatePack(pack, { root, cacheRoot }) {
  const sourceRoot = path.join(cacheRoot, pack.slug);
  const source = await readJson(path.join(sourceRoot, "pack.json"));
  if (!source) throw new Error(`${pack.slug} is not downloaded. Run "cf-telegram import" for it.`);
  if (source.version !== 1 || source.key !== pack.key) {
    throw new Error(`${path.join(sourceRoot, "pack.json")} is not a download of ${pack.key}.`);
  }
  if (source.items.length === 0) throw new Error(`${pack.slug} is empty.`);

  const files = layout(root);
  const stage = path.join(root, ".cache", `stage-${process.pid}-${randomUUID()}`);
  try {
    await mkdir(path.join(stage, "assets"), { recursive: true });
    const positions = itemPositions(pack, source.items);
    // An item that Telegram did not serve keeps its number.
    const converted = await convertAll(source.items, (item, index) =>
      item.unavailable
        ? undefined
        : convertItem(pack, source, item, positions[index], index, sourceRoot, stage),
    );
    const assets = converted.filter(Boolean);
    await replaceDirectory(path.join(stage, "assets"), files.assets(pack.slug));
    const { key, slug, componentPrefix, type } = pack;
    const catalogPack = {
      key,
      slug,
      componentPrefix,
      type,
      title: source.title,
      sourceUrl: source.sourceUrl,
      stickerCount: assets.length,
      catalogPath: `${slug}.json`,
    };
    await mkdir(path.dirname(files.catalog(slug)), { recursive: true });
    await writeFile(files.catalog(slug), catalogFile(catalogPack, assets));
    return assets.length;
  } finally {
    await rm(stage, { force: true, recursive: true });
  }
}

/** Rebuilds the list of packs and the notices from the catalogs of all generated packs. */
export async function writeIndexes(packs, { root }) {
  const files = layout(root);
  const catalogs = (await Promise.all(packs.map(({ slug }) => readJson(files.catalog(slug))))).filter(
    Boolean,
  );
  const descriptors = catalogs.map(({ pack }) => pack);
  await writeFile(files.index, json({ version: 1, packs: descriptors }));
  await writeFile(path.join(root, "src", "index.ts"), rootIndex(descriptors));
  await writeFile(path.join(root, "THIRD_PARTY_NOTICES.md"), thirdPartyNotices(descriptors));
  return descriptors.reduce((count, { stickerCount }) => count + stickerCount, 0);
}
