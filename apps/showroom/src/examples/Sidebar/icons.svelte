<script lang="ts">
  import { House, Inbox, Users } from "@lucide/svelte";
  import { Sidebar } from "@cofob/design-system-svelte";
</script>

{#snippet overview()}<House />{/snippet}
{#snippet inbox()}<Inbox />{/snippet}
{#snippet members()}<Users />{/snippet}

<Sidebar
  label="Team"
  groups={[
    {
      id: "team",
      links: [
        { href: "/team/", label: "Overview", icon: overview, current: true },
        { href: "/team/inbox/", label: "Inbox", icon: inbox, badge: 12 },
        { href: "/team/members/", label: "Members", icon: members },
      ],
    },
  ]}
/>
