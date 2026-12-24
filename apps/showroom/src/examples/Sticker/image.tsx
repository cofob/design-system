import { Sticker } from "@cofob/design-system-react";

export function StickerImageExample() {
  return (
    <Sticker data-image="true">
      <img
        src="https://sticks.cfb.wtf/ph-silver/084.647a049ccbc2.webp"
        alt="A smiling fox"
        width={192}
        height={192}
      />
    </Sticker>
  );
}
