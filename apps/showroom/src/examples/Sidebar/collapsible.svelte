<script lang="ts">
  import { Sidebar } from "@cofob/design-system-svelte";

  const groups = [
    { id: "start", label: "Start", links: [{ href: "/docs/setup/", label: "Setup" }] },
    {
      id: "guides",
      label: "Guides",
      collapsible: true,
      links: [
        { href: "/docs/themes/", label: "Themes", current: true },
        { href: "/docs/forms/", label: "Forms" },
      ],
    },
    {
      id: "reference",
      label: "Reference",
      collapsible: true,
      defaultOpen: false,
      links: [
        { href: "/docs/tokens/", label: "Tokens" },
        { href: "/docs/types/", label: "Types" },
      ],
    },
  ];
</script>

<Sidebar label="Documentation" {groups} />
