<script lang="ts">
  import { SearchResultCard } from "@cofob/design-system-svelte";

  const result = {
    href: "/blog/wireguard/",
    title: "How to set up WireGuard",
    description: "Install the server, add a client, and check the connection.",
  };
</script>

<SearchResultCard {result} query="server" />
