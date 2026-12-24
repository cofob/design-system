import { ResponsiveImage } from "@cofob/design-system-react";

const image = {
  src: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'><path fill='%23fdba74' d='M0 0h16v9H0'/><path fill='%23475569' d='m0 9 7-7 9 7'/></svg>",
  alt: "A ridge at sunset",
  width: 1280,
  height: 720,
};

export function ResponsiveImageCaptionExample() {
  return <ResponsiveImage image={image} caption="The ridge from the south." />;
}
