import { Avatar } from "@cofob/design-system-react";

const photo = {
  src: "https://sticks.cfb.wtf/ph-silver/084.647a049ccbc2.webp",
  alt: "Fox",
  width: 192,
  height: 192,
};

export function AvatarExternalExample() {
  return <Avatar name="Fox" image={photo} loading="eager" referrerPolicy="origin" />;
}
