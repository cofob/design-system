import { MediaGrid } from "@cofob/design-system-react";

const albums = [
  {
    href: "/photos/lakes/",
    src: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'><path fill='%237dd3fc' d='M0 0h16v9H0'/><path fill='%23166534' d='m0 9 5-5 4 3 3-3 4 5'/></svg>",
    alt: "Lakes",
  },
  {
    href: "/photos/forests/",
    src: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'><path fill='%23bbf7d0' d='M0 0h16v9H0'/><path fill='%2315803d' d='m1 9 3-7 3 7 2-5 3 5 2-6 2 6'/></svg>",
    alt: "Forests",
  },
];

export function MediaGridLinksExample() {
  return (
    <MediaGrid>
      {albums.map((album) => (
        <li key={album.href}>
          <a href={album.href}>
            <img src={album.src} alt={album.alt} width={1280} height={720} loading="lazy" />
          </a>
        </li>
      ))}
    </MediaGrid>
  );
}
