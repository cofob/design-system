import { PageLinks } from "@cofob/design-system-react";

export function PageLinksLabelsExample() {
  return (
    <PageLinks
      label="More posts"
      previous={{ href: "/blog/fan/", label: "Newer post", title: "A quiet fan for the server" }}
      next={{ href: "/blog/disk/", label: "Older post", title: "How I replaced a broken disk" }}
    />
  );
}
