import type { Photo } from "../types";

const photo = (name: string, alt: string): Photo => ({
  src: `media/${name}.webp`,
  width: 1200,
  height: 800,
  alt,
});

export const photos = {
  ridge: photo("ridge", "Mountain ridge with forest in front"),
  lake: photo("lake", "Lake with trees in the evening"),
  forest: photo("forest", "Forest in fog"),
  night: photo("night", "Forest at night with the moon"),
  snow: photo("snow", "Mountains with snow"),
  coast: photo("coast", "Calm bay with green hills"),
  dunes: photo("dunes", "Sand dunes in the evening"),
  autumn: photo("autumn", "Hills with orange trees"),
};
