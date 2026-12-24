import { MediaGrid } from "@cofob/design-system-react";

const photos = [
  {
    src: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'><path fill='%23fdba74' d='M0 0h16v9H0'/><path fill='%23475569' d='m0 9 7-7 9 7'/></svg>",
    alt: "A ridge at sunset",
  },
  {
    src: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'><path fill='%237dd3fc' d='M0 0h16v9H0'/><path fill='%23166534' d='m0 9 5-5 4 3 3-3 4 5'/></svg>",
    alt: "A lake between two hills",
  },
];

export function MediaGridExample() {
  return (
    <MediaGrid>
      {photos.map((photo) => (
        <li key={photo.alt}>
          <img src={photo.src} alt={photo.alt} width={1280} height={720} loading="lazy" />
        </li>
      ))}
    </MediaGrid>
  );
}
