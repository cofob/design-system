import { ResponsiveImage } from "@cofob/design-system-react";

const day = {
  src: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'><path fill='%237dd3fc' d='M0 0h16v9H0'/><path fill='%23166534' d='m0 9 5-5 4 3 3-3 4 5'/></svg>",
  alt: "The lake by day",
  width: 1280,
  height: 720,
};
const night = {
  src: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'><path fill='%231e293b' d='M0 0h16v9H0'/><path fill='%23052e16' d='m0 9 5-5 4 3 3-3 4 5'/></svg>",
  alt: "The lake at night",
  width: 1280,
  height: 720,
};

export function ResponsiveImageDarkExample() {
  return <ResponsiveImage image={day} darkImage={night} />;
}
