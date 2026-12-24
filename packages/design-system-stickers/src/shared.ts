import type { AnimatedEmojiAsset, AnimatedStickerAsset, StaticEmojiAsset } from "./types.js";

/** Public host of the media files. */
export const DEFAULT_STICKER_ASSET_BASE = "https://sticks.cfb.wtf";

export function resolveStickerAsset(
  sticker: { assetPath: string },
  baseUrl = DEFAULT_STICKER_ASSET_BASE,
): string {
  const base = baseUrl.replace(/\/+$/u, "");
  const assetPath = sticker.assetPath.replace(/^\/+/, "");
  return `${base}/${assetPath}`;
}

export function resolveAnimatedSticker(
  sticker: AnimatedStickerAsset,
  baseUrl = DEFAULT_STICKER_ASSET_BASE,
): AnimatedStickerModel {
  const base = {
    src: resolveStickerAsset(sticker, baseUrl),
    width: sticker.width,
    height: sticker.height,
  };
  return sticker.sourceFormat === "tgs"
    ? { ...base, skeletonSvg: sticker.skeletonSvg }
    : {
        ...base,
        firstFrameSrc: resolveStickerAsset({ assetPath: sticker.firstFrameAssetPath }, baseUrl),
      };
}

export function resolveAnimatedEmoji(
  emoji: AnimatedEmojiAsset,
  baseUrl = DEFAULT_STICKER_ASSET_BASE,
): AnimatedEmojiModel {
  return {
    src: resolveStickerAsset(emoji, baseUrl),
    firstFrameSrc: resolveStickerAsset({ assetPath: emoji.firstFrameAssetPath }, baseUrl),
    width: emoji.width,
    height: emoji.height,
  };
}

export function resolveStaticEmoji(
  emoji: StaticEmojiAsset,
  baseUrl = DEFAULT_STICKER_ASSET_BASE,
): StaticEmojiModel {
  return {
    src: resolveStickerAsset(emoji, baseUrl),
    alt: emoji.emoji,
    width: emoji.width,
    height: emoji.height,
  };
}

interface AnimatedStickerModelBase {
  src: string;
  width: number;
  height: number;
}

export type AnimatedStickerModel = AnimatedStickerModelBase &
  ({ skeletonSvg: string; firstFrameSrc?: never } | { skeletonSvg?: never; firstFrameSrc: string });

export type AnimatedEmojiModel = AnimatedStickerModelBase & { skeletonSvg?: never; firstFrameSrc: string };

export interface StaticEmojiModel extends AnimatedStickerModelBase {
  alt: string;
}
