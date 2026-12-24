import { PageLinks } from "@cofob/design-system-react";

export function PageLinksExample() {
  return (
    <PageLinks
      previous={{ href: "/docs/install/", title: "Installation" }}
      next={{ href: "/docs/backup/", title: "Backups" }}
    />
  );
}
