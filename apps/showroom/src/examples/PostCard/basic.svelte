<script lang="ts">
  import { PostCard } from "@cofob/design-system-svelte";

  const post = {
    href: "/blog/wireguard/",
    title: "How to set up WireGuard",
    excerpt: "Install the server, add a client, and check the connection.",
  };
</script>

<PostCard {post} headingLevel={3} />
