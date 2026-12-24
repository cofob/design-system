import { AnimatedSticker } from "@cofob/design-system-react";

const mouse = {
  src: "https://sticks.cfb.wtf/animated-chris/001.06140375ec88.webm",
  // Use only trusted SVG: the component does not sanitize it.
  skeletonSvg:
    '<svg viewBox="0 0 8 8"><circle cx="2" cy="2" r="1.5" fill="pink"/><circle cx="6" cy="2" r="1.5" fill="pink"/><path fill="gray" d="M1 8V5l3-3 3 3v3"/></svg>',
  width: 192,
  height: 192,
};

export function AnimatedStickerSvgExample() {
  return <AnimatedSticker sticker={mouse} alt="A mouse straightens its tie" />;
}
