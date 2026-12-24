import { ResponsiveImage } from "@cofob/design-system-react";

const image = {
  src: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'><path fill='%23bbf7d0' d='M0 0h16v9H0'/><path fill='%2315803d' d='m1 9 3-7 3 7 2-5 3 5 2-6 2 6'/></svg>",
  alt: "A forest",
  width: 1280,
  height: 720,
};

export function ResponsiveImagePriorityExample() {
  return <ResponsiveImage image={image} loading="eager" fetchPriority="high" />;
}
