import { Avatar, Inline } from "@cofob/design-system-react";

const image = {
  src: "https://sticks.cfb.wtf/ph-silver/084.647a049ccbc2.webp",
  alt: "Fox",
  width: 192,
  height: 192,
};

export function AvatarBadgeExample() {
  return (
    <Inline gap="md">
      <Avatar name="Fox" image={image} badge={4} badgeLabel="4 unread messages" />
      <Avatar name="Ada Lovelace" badge badgeLabel="online" />
    </Inline>
  );
}
