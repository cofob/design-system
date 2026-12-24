import { LatestPostCard } from "@cofob/design-system-react";

const post = {
  href: "/blog/wireguard/",
  title: "How to set up WireGuard",
  description: "Install the server, add a client, and check the connection.",
  published: "19 July 2026",
  publishedAt: "2026-07-19",
  readingTime: "4 min read",
};

export function LatestPostCardExample() {
  return <LatestPostCard post={post} />;
}
