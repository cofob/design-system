<script lang="ts">
  import { Navbar } from "@cofob/design-system-svelte";

  const links = [
    { href: "/blog/", label: "Blog", current: true },
    { href: "/projects/", label: "Projects" },
    { href: "/about/", label: "About" },
  ];
</script>

<Navbar brand="Field notes" {links} />
