import type { CSSProperties } from "react";
import { AnimatedEmoji } from "@cofob/design-system-react";

const heart = {
  src: "https://sticks.cfb.wtf/telegram-emoji/2764.1186b5d3ffc9.webm",
  firstFrameSrc: "https://sticks.cfb.wtf/telegram-emoji/2764.first-frame.a9731b1d2017.webp",
  width: 100,
  height: 100,
};

export function AnimatedEmojiSizeExample() {
  return (
    <AnimatedEmoji
      emoji={heart}
      alt="heart"
      preload="none"
      repaint
      style={{ "--cf-emoji-size": "3rem" } as CSSProperties}
    />
  );
}
