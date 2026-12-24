export type StickerAssetKind = "static" | "animated";
export type StickerPackType = "sticker" | "emoji";
export type AnimatedStickerSourceFormat = "tgs" | "video";

export interface StickerPack {
  key: string;
  slug: string;
  title: string;
  type: StickerPackType;
  sourceUrl: string;
  componentPrefix: string;
  stickerCount: number;
  catalogPath: string;
}

/** Paths below the asset base URL, one for each format. */
export interface StickerFiles {
  /** The file from Telegram: TGS, WebM, or WebP. */
  original: string;
  /** Image, or the first frame of an animation. */
  webp: string;
  /** The same image on white. Single-color emoji do not have it. */
  jpg?: string;
  /** First frame of a vector animation. */
  svg?: string;
  webm?: string;
  /** Animation for browsers that do not show transparent WebM. */
  animatedWebp?: string;
}

interface AssetBase {
  id: string;
  index: number;
  componentName: string;
  emoji: string;
  pack: string;
  packTitle: string;
  sourceUrl: string;
  /** Path below the asset base URL. */
  assetPath: string;
  files: StickerFiles;
  sha256: string;
}

interface AnimatedAssetBase {
  kind: "animated";
  mediaType: "video/webm";
  fps: number;
  frameCount: number;
  duration: number;
}

interface StickerAssetBase extends AssetBase {
  type?: never;
  width: 192;
  height: 192;
}

export interface StaticStickerAsset extends StickerAssetBase {
  kind: "static";
  mediaType: "image/webp";
}

export interface VectorAnimatedStickerAsset extends StickerAssetBase, AnimatedAssetBase {
  sourceFormat: "tgs";
  skeletonSvg: string;
}

export interface VideoAnimatedStickerAsset extends StickerAssetBase, AnimatedAssetBase {
  sourceFormat: "video";
  firstFrameAssetPath: string;
}

export type AnimatedStickerAsset = VectorAnimatedStickerAsset | VideoAnimatedStickerAsset;

export type StickerAsset = StaticStickerAsset | AnimatedStickerAsset;

interface EmojiAssetBase extends AssetBase {
  type: "emoji";
  width: 100;
  height: 100;
  /** Identifier in Telegram messages. The standard emoji do not have one. */
  customEmojiId?: string;
  /** The emoji has one color, and the text color must replace it. */
  needsRepainting: boolean;
}

export interface StaticEmojiAsset extends EmojiAssetBase {
  kind: "static";
  mediaType: "image/webp";
}

export interface AnimatedEmojiAsset extends EmojiAssetBase, AnimatedAssetBase {
  sourceFormat: AnimatedStickerSourceFormat;
  firstFrameAssetPath: string;
}

export type EmojiAsset = StaticEmojiAsset | AnimatedEmojiAsset;

/** An item of a catalog, without the inline SVG. */
export type StickerAssetIndexEntry =
  StaticStickerAsset | Omit<VectorAnimatedStickerAsset, "skeletonSvg"> | VideoAnimatedStickerAsset;

export type EmojiAssetIndexEntry = EmojiAsset;
