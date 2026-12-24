<script lang="ts">
  import { Navbar, Text } from "@cofob/design-system-svelte";

  const links = [
    { href: "/inbox/", label: "Inbox" },
    { href: "/sent/", label: "Sent" },
  ];
  let open = $state(false);
</script>

<Navbar brand="Mail" menuLabel="Mail" {links} {open} onOpenChange={(next) => (open = next)} />
<Text>Small screen menu: {open ? "open" : "closed"}</Text>
