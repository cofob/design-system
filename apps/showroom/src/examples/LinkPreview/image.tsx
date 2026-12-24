import { LinkPreview } from "@cofob/design-system-react";

const map = {
  src: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 8'><path fill='%23d9f99d' d='M0 0h16v8H0'/><path stroke='%23fff' fill='none' d='M0 6 9 3l7 1M7 0l2 8'/></svg>",
  alt: "",
  width: 640,
  height: 320,
};

export function LinkPreviewImageExample() {
  return <LinkPreview href="https://example.com/" title="North gate" site="Map" image={map} external />;
}
