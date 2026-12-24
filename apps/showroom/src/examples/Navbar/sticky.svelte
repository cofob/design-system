<script lang="ts">
  import { Card, Navbar, Stack } from "@cofob/design-system-svelte";

  const links = [
    { href: "/news/", label: "News" },
    { href: "/archive/", label: "Archive" },
  ];
  const messages = [
    "Your order left the warehouse.",
    "The meeting moved to Thursday.",
    "The invoice for July is ready.",
    "Two new comments on your photo.",
    "The backup finished at 03:12.",
    "Your library books are due on Friday.",
  ];
</script>

<div
  role="region"
  aria-label="Messages"
  tabindex="0"
  style="inline-size: 100%; block-size: 16rem; overflow-y: auto"
>
  <Navbar sticky surface="translucent" brand="Messages" menuLabel="Messages" {links} />
  <Stack>
    {#each messages as message (message)}
      <Card>{message}</Card>
    {/each}
  </Stack>
</div>
