import { AnimatedEmoji, Heading } from "@cofob/design-system-react";

const heart = {
  src: "https://sticks.cfb.wtf/telegram-emoji/2764.1186b5d3ffc9.webm",
  firstFrameSrc: "https://sticks.cfb.wtf/telegram-emoji/2764.first-frame.a9731b1d2017.webp",
  width: 100,
  height: 100,
};

export function AnimatedEmojiDecorativeExample() {
  return (
    <Heading level={2}>
      Favorites <AnimatedEmoji emoji={heart} alt="" repaint />
    </Heading>
  );
}
