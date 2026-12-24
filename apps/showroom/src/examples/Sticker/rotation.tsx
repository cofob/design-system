import { Inline, Sticker } from "@cofob/design-system-react";

export function StickerRotationExample() {
  return (
    <Inline>
      <Sticker rotation={-6}>-6</Sticker>
      <Sticker rotation={-3}>-3</Sticker>
      <Sticker rotation={0}>0</Sticker>
      <Sticker rotation={3}>3</Sticker>
      <Sticker rotation={6}>6</Sticker>
    </Inline>
  );
}
