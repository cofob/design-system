import { SearchResultCard } from "@cofob/design-system-react";

const result = {
  href: "/blog/wireguard/",
  title: "How to set up WireGuard",
  description: "Install the server, add a client, and check the connection.",
};

export function SearchResultCardExample() {
  return <SearchResultCard result={result} query="server" />;
}
