import { AnimatedSticker, AnimatedStickerToggle, Stack } from "@cofob/design-system-react";

const mouse = {
  src: "https://sticks.cfb.wtf/animated-chris/001.06140375ec88.webm",
  firstFrameSrc:
    "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'><circle cx='2' cy='2' r='1.5' fill='pink'/><circle cx='6' cy='2' r='1.5' fill='pink'/><path fill='gray' d='M1 8V5l3-3 3 3v3'/></svg>",
  width: 192,
  height: 192,
};

export function AnimatedStickerToggleStickerExample() {
  return (
    <Stack align="center">
      <AnimatedSticker sticker={mouse} alt="A mouse straightens its tie" />
      <AnimatedStickerToggle label="Animate the mouse" />
    </Stack>
  );
}
