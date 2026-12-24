<script lang="ts">
  import { BlueLine, Navbar, ThemeProvider, ThemeToggle } from "@cofob/design-system-svelte";

  const links = [
    { href: "/docs/install/", label: "Install" },
    { href: "/docs/api/", label: "API" },
  ];
</script>

<ThemeProvider>
  <Navbar brandLabel="Docs home" brandHref="/docs/" menuLabel="Documentation" {links}>
    {#snippet brandContent()}<BlueLine>Docs</BlueLine>{/snippet}
    {#snippet actions()}<ThemeToggle />{/snippet}
  </Navbar>
</ThemeProvider>
