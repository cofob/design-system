import type { Component, ComponentProps } from "svelte";

import type {
  AnimatedEmojiAsset,
  AnimatedStickerAsset,
  StaticEmojiAsset,
  StaticStickerAsset,
} from "../types.js";
import AnimatedEmoji from "./AnimatedEmojiAsset.svelte";
import AnimatedSticker from "./AnimatedStickerAsset.svelte";
import StaticEmoji from "./StaticEmojiAsset.svelte";
import StaticSticker from "./StaticStickerAsset.svelte";

export type StaticStickerComponentProps = Omit<ComponentProps<typeof StaticSticker>, "asset">;
export type AnimatedStickerComponentProps = Omit<ComponentProps<typeof AnimatedSticker>, "asset">;
export type StaticEmojiComponentProps = Omit<ComponentProps<typeof StaticEmoji>, "asset">;
export type AnimatedEmojiComponentProps = Omit<ComponentProps<typeof AnimatedEmoji>, "asset">;

export type GeneratedStaticStickerComponent = Component<StaticStickerComponentProps> & {
  asset: StaticStickerAsset;
};
export type GeneratedAnimatedStickerComponent = Component<AnimatedStickerComponentProps> & {
  asset: AnimatedStickerAsset;
};
export type GeneratedStaticEmojiComponent = Component<StaticEmojiComponentProps> & {
  asset: StaticEmojiAsset;
};
export type GeneratedAnimatedEmojiComponent = Component<AnimatedEmojiComponentProps> & {
  asset: AnimatedEmojiAsset;
};

/** The props with the asset. A copy would lose the props that a spread adds later. */
function withAsset<Props extends object, Asset>(props: Props, asset: Asset): Props & { asset: Asset } {
  return new Proxy(props, {
    get: (target, key) => (key === "asset" ? asset : Reflect.get(target, key)),
    has: (target, key) => key === "asset" || Reflect.has(target, key),
    ownKeys: (target) => [...new Set([...Reflect.ownKeys(target), "asset"])],
    getOwnPropertyDescriptor: (target, key) =>
      key === "asset"
        ? { configurable: true, enumerable: true, value: asset }
        : Reflect.getOwnPropertyDescriptor(target, key),
  }) as Props & { asset: Asset };
}

/** A Svelte component is a function, so a pack needs one module and not one file for each component. */
function createComponent<Props extends object, Asset>(
  base: Component<Props & { asset: Asset }>,
  asset: Asset,
): Component<Props> & { asset: Asset } {
  const component: Component<Props> = (internals, props) => base(internals, withAsset(props, asset));
  return Object.assign(component, { asset });
}

export function createStaticStickerComponent(asset: StaticStickerAsset): GeneratedStaticStickerComponent {
  return createComponent<StaticStickerComponentProps, StaticStickerAsset>(StaticSticker, asset);
}

export function createAnimatedStickerComponent(
  asset: AnimatedStickerAsset,
): GeneratedAnimatedStickerComponent {
  return createComponent<AnimatedStickerComponentProps, AnimatedStickerAsset>(AnimatedSticker, asset);
}

export function createStaticEmojiComponent(asset: StaticEmojiAsset): GeneratedStaticEmojiComponent {
  return createComponent<StaticEmojiComponentProps, StaticEmojiAsset>(StaticEmoji, asset);
}

export function createAnimatedEmojiComponent(asset: AnimatedEmojiAsset): GeneratedAnimatedEmojiComponent {
  return createComponent<AnimatedEmojiComponentProps, AnimatedEmojiAsset>(AnimatedEmoji, asset);
}
