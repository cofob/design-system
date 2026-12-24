<script lang="ts">
  import { Sidebar } from "@cofob/design-system-svelte";

  const groups = [
    {
      id: "site",
      links: [
        { href: "/components/", label: "Components", current: true },
        { href: "/foundations/", label: "Foundations" },
        { href: "/installation/", label: "Installation" },
      ],
    },
  ];
</script>

<Sidebar {groups} />
