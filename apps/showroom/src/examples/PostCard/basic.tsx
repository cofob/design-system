import { PostCard } from "@cofob/design-system-react";

const post = {
  href: "/blog/wireguard/",
  title: "How to set up WireGuard",
  excerpt: "Install the server, add a client, and check the connection.",
};

export function PostCardExample() {
  return <PostCard post={post} headingLevel={3} />;
}
