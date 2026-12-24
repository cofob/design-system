import { Avatar } from "@cofob/design-system-react";

const portrait = {
  src: "https://sticks.cfb.wtf/ph-silver/084.647a049ccbc2.webp",
  alt: "Portrait of Fox",
  width: 192,
  height: 192,
};

export function AvatarExample() {
  return <Avatar name="Fox" image={portrait} />;
}
