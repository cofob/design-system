import { LatestPostCard } from "@cofob/design-system-react";

const post = { href: "/projects/backup-tool/", title: "Backup tool 2.0" };

export function LatestPostCardEyebrowExample() {
  return <LatestPostCard post={post} eyebrow="New project" headingLevel={3} />;
}
