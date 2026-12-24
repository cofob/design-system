import { readFile } from "node:fs/promises";
import path from "node:path";

import { packs, type EmojiAsset, type StickerAsset, type StickerPack } from "@cofob/design-system-stickers";

import {
  describeCatalog,
  readDescriptions,
} from "../../../../packages/design-system-stickers/scripts/lib/descriptions.mjs";

export type GallerySticker = (StickerAsset | EmojiAsset) & { nsfw?: boolean; meta?: boolean };

export interface StickerPackCatalog {
  version: 1;
  pack: StickerPack;
  stickers: GallerySticker[];
}

const root = path.resolve(process.cwd(), "../../packages/design-system-stickers");
let catalogs: Promise<StickerPackCatalog[]> | undefined;

async function readCatalog({ slug, catalogPath }: StickerPack): Promise<StickerPackCatalog> {
  const file = path.join(root, "src/generated/catalogs", catalogPath);
  const catalog = JSON.parse(await readFile(file, "utf8")) as StickerPackCatalog;
  const { version, pack, stickers } = describeCatalog(catalog, await readDescriptions(root, slug));
  const visible = stickers.filter(({ nsfw, meta }) => !nsfw && !meta);
  return { version, pack: { ...pack, stickerCount: visible.length }, stickers: visible };
}

/**
 * The catalogs of all packs by title. Items for adults and items about a pack are not in them, the same as on
 * the page of sticks.cfb.wtf before a visitor turns them on.
 */
export function loadStickerPackCatalogs(): Promise<StickerPackCatalog[]> {
  return (catalogs ??= Promise.all(packs.map(readCatalog)).then((all) =>
    all
      .filter(({ stickers }) => stickers.length > 0)
      .toSorted((left, right) => left.pack.title.localeCompare(right.pack.title)),
  ));
}
