import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import { packs as allPacks } from "./index.js";
import { DEFAULT_STICKER_ASSET_BASE, resolveStickerAsset } from "./shared.js";
import type { EmojiAsset, StickerAsset } from "./types.js";

const PARALLEL_DOWNLOADS = 8;
const ATTEMPTS = 3;

export interface CopyOptions {
  outputDir: string;
  /** Slugs. All packs by default. */
  packs?: string[];
  baseUrl?: string;
  request?: typeof fetch;
  /** Returns the metadata of a pack. */
  readPack?: (slug: string) => Promise<(StickerAsset | EmojiAsset)[]>;
}

interface MediaFile {
  assetPath: string;
  /** Start of the SHA-256 hash, which is also in the file name. */
  hash: string;
}

const importPack = async (slug: string) =>
  Object.values((await import(`./packs/${slug}.js`)) as Record<string, StickerAsset | EmojiAsset>);

async function readMedia(packs: string[], readPack = importPack): Promise<MediaFile[]> {
  const available: string[] = allPacks.map(({ slug }) => slug);
  const unknown = packs.filter((pack) => !available.includes(pack));
  if (unknown.length > 0) throw new Error(`Unknown packs: ${unknown.join(", ")}.`);
  const files: MediaFile[] = [];
  for (const pack of packs.length > 0 ? packs : available) {
    for (const sticker of await readPack(pack)) {
      const paths = [sticker.assetPath];
      if ("firstFrameAssetPath" in sticker) paths.push(sticker.firstFrameAssetPath);
      for (const assetPath of paths) {
        const hash = assetPath.match(/\.([a-f0-9]{12})\.\w+$/u)?.[1];
        if (!hash) throw new Error(`${assetPath} has no hash.`);
        files.push({ assetPath, hash });
      }
    }
  }
  return files;
}

const matches = (content: Uint8Array, { hash }: MediaFile) =>
  createHash("sha256").update(content).digest("hex").startsWith(hash);

async function download(file: MediaFile, target: string, baseUrl: string, request: typeof fetch) {
  const existing = await readFile(target).catch(() => undefined);
  if (existing && matches(existing, file)) return;
  const url = resolveStickerAsset(file, baseUrl);
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await request(url, { signal: AbortSignal.timeout(60_000) });
      if (!response.ok) throw new Error(`status ${response.status}`);
      const content = new Uint8Array(await response.arrayBuffer());
      if (!matches(content, file)) throw new Error("the content does not match its hash");
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(`${target}.part`, content);
      await rename(`${target}.part`, target);
      return;
    } catch (error) {
      if (attempt >= ATTEMPTS) {
        throw new Error(`Could not download ${url}: ${(error as Error).message}`, { cause: error });
      }
    }
  }
}

/** Downloads the media files of the packs and returns their number. Existing files stay. */
export async function copyStickers({
  outputDir,
  packs = [],
  baseUrl = DEFAULT_STICKER_ASSET_BASE,
  request = fetch,
  readPack,
}: CopyOptions): Promise<number> {
  const files = await readMedia(packs, readPack);
  let next = 0;
  await Promise.all(
    Array.from({ length: PARALLEL_DOWNLOADS }, async () => {
      while (next < files.length) {
        const file = files[next++]!;
        try {
          await download(file, path.join(outputDir, file.assetPath), baseUrl, request);
        } catch (error) {
          // The other downloads must not take the next file.
          next = files.length;
          throw error;
        }
      }
    }),
  );
  return files.length;
}
