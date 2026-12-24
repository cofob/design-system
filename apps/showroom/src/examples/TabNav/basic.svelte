<script lang="ts">
  import { TabNav } from "@cofob/design-system-svelte";

  const links = [
    { href: "/project/", label: "Overview", current: true },
    { href: "/project/issues/", label: "Issues" },
    { href: "/project/settings/", label: "Settings" },
  ];
</script>

<TabNav label="Project" {links} />
