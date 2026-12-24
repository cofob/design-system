// Separate from react-runtime, so that stickers also work with adapter versions that have no AnimatedEmoji.
import {
  AnimatedEmoji,
  type AnimatedEmojiProps,
  InlineEmoji,
  type InlineEmojiProps,
} from "@cofob/design-system-react";
import type { ReactElement } from "react";

import { resolveAnimatedEmoji, resolveStaticEmoji } from "./shared.js";
import type { AnimatedEmojiAsset, StaticEmojiAsset } from "./types.js";

export interface StaticEmojiComponentProps extends Omit<InlineEmojiProps, "image"> {
  assetBaseUrl?: string;
}

export interface AnimatedEmojiComponentProps extends Omit<AnimatedEmojiProps, "emoji" | "alt"> {
  /** Defaults to the Unicode emoji. */
  alt?: string;
  assetBaseUrl?: string;
}

export interface GeneratedStaticEmojiComponent {
  (props: StaticEmojiComponentProps): ReactElement;
  asset: StaticEmojiAsset;
}

export interface GeneratedAnimatedEmojiComponent {
  (props: AnimatedEmojiComponentProps): ReactElement;
  asset: AnimatedEmojiAsset;
}

export function createStaticEmojiComponent(asset: StaticEmojiAsset): GeneratedStaticEmojiComponent {
  function StaticEmojiComponent({ assetBaseUrl, ...props }: StaticEmojiComponentProps) {
    return (
      <InlineEmoji
        repaint={asset.needsRepainting}
        {...props}
        image={resolveStaticEmoji(asset, assetBaseUrl)}
      />
    );
  }
  StaticEmojiComponent.asset = asset;
  return StaticEmojiComponent;
}

export function createAnimatedEmojiComponent(asset: AnimatedEmojiAsset): GeneratedAnimatedEmojiComponent {
  function AnimatedEmojiComponent({
    alt = asset.emoji,
    assetBaseUrl,
    ...props
  }: AnimatedEmojiComponentProps) {
    return (
      <AnimatedEmoji
        repaint={asset.needsRepainting}
        {...props}
        alt={alt}
        emoji={resolveAnimatedEmoji(asset, assetBaseUrl)}
      />
    );
  }
  AnimatedEmojiComponent.asset = asset;
  return AnimatedEmojiComponent;
}
