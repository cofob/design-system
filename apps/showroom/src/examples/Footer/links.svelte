<script lang="ts">
  import { Footer } from "@cofob/design-system-svelte";

  const links = [
    { href: "/privacy/", label: "Privacy" },
    { href: "/terms/", label: "Terms" },
  ];
</script>

<Footer brand="Field notes" copyright="© 2026 Field notes" {links} />
