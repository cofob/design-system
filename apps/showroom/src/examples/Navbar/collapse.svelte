<script lang="ts">
  import { Navbar } from "@cofob/design-system-svelte";

  const links = [
    { href: "/shop/", label: "Shop" },
    { href: "/cart/", label: "Cart" },
  ];
</script>

<Navbar brand="Tablet" menuLabel="Tablet" {links} collapseAt="tablet" menuToggleLabel="Shop menu" />
<Navbar brand="Never" menuLabel="Never" {links} collapseAt="never" />
