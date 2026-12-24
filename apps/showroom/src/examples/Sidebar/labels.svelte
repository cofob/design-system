<script lang="ts">
  import { Sidebar } from "@cofob/design-system-svelte";

  const groups = [
    {
      id: "settings",
      links: [
        { href: "/settings/profile/", label: "Profile", current: true },
        { href: "/settings/billing/", label: "Billing" },
      ],
    },
  ];
</script>

<Sidebar label="Settings" triggerLabel="Settings" closeLabel="Close settings" {groups} />
