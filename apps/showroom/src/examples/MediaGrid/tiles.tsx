import { MediaGrid } from "@cofob/design-system-react";

const colors = ["Orange", "Green", "Blue", "Purple", "Red"];
const photos = ["fdba74", "86efac", "7dd3fc", "d8b4fe", "fca5a5"].map((color, index) => ({
  src: `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'><path fill='%23${color}' d='M0 0h16v9H0'/></svg>`,
  alt: colors[index]!,
}));

export function MediaGridTilesExample() {
  return (
    <MediaGrid variant="tiles">
      {photos.map((photo) => (
        <li key={photo.alt}>
          <img src={photo.src} alt={photo.alt} width={1280} height={720} />
        </li>
      ))}
    </MediaGrid>
  );
}
