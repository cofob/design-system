import { ResponsiveImage } from "@cofob/design-system-react";

const image = {
  src: "/images/valley-1280.webp",
  srcSet: "/images/valley-640.webp 640w, /images/valley-1280.webp 1280w",
  sizes: "(min-width: 48rem) 40rem, 100vw",
  alt: "A valley in the morning",
  width: 1280,
  height: 720,
};

export function ResponsiveImageSourcesExample() {
  return <ResponsiveImage image={image} />;
}
