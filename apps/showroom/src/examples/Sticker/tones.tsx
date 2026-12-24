import { Inline, Sticker } from "@cofob/design-system-react";

export function StickerTonesExample() {
  return (
    <Inline>
      <Sticker tone="neutral">Draft</Sticker>
      <Sticker tone="accent">Featured</Sticker>
      <Sticker tone="info">Beta</Sticker>
      <Sticker tone="success">Shipped</Sticker>
      <Sticker tone="warning">Unstable</Sticker>
      <Sticker tone="danger">Removed</Sticker>
    </Inline>
  );
}
