<script lang="ts">
  import { Navbar } from "@cofob/design-system-svelte";

  const links = [
    { href: "/photos/", label: "Photos" },
    { href: "/albums/", label: "Albums" },
  ];
</script>

<Navbar brand="Gallery" menuLabel="Gallery" {links} menuVariant="flush" surface="translucent" />
