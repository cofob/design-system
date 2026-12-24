import { InlineEmoji, Text } from "@cofob/design-system-react";

const fox = {
  src: "https://sticks.cfb.wtf/ph-silver/084.647a049ccbc2.webp",
  alt: "fox",
  width: 192,
  height: 192,
};

export function InlineEmojiReferrerExample() {
  return (
    <Text>
      Loaded with the origin: <InlineEmoji image={fox} referrerPolicy="origin" />
    </Text>
  );
}
