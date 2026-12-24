import { InlineEmoji, Text } from "@cofob/design-system-react";

const fox = {
  src: "https://sticks.cfb.wtf/ph-silver/084.647a049ccbc2.webp",
  alt: "fox",
  width: 192,
  height: 192,
};

export function InlineEmojiExample() {
  return (
    <Text>
      The <InlineEmoji image={fox} /> is in the garden.
    </Text>
  );
}
