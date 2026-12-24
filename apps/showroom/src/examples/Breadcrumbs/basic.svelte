<script lang="ts">
  import { Breadcrumbs } from "@cofob/design-system-svelte";

  const path = [
    { label: "Home", href: "/" },
    { label: "Guides", href: "/guides/" },
    { label: "Keyboard navigation" },
  ];
</script>

<Breadcrumbs items={path} />
