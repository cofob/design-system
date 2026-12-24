import { AnimatedStickerToggle, Inline } from "@cofob/design-system-react";

export function AnimatedStickerToggleSizesExample() {
  return (
    <Inline>
      <AnimatedStickerToggle label="Small" size="sm" />
      <AnimatedStickerToggle label="Medium" size="md" />
      <AnimatedStickerToggle label="Large" size="lg" />
    </Inline>
  );
}
