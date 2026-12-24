<script lang="ts">
  import { Badge, List } from "@cofob/design-system-svelte";
  import { Folder } from "@lucide/svelte";
</script>

{#snippet folder()}<Folder />{/snippet}
{#snippet privateBadge()}<Badge>Private</Badge>{/snippet}
{#snippet publicBadge()}<Badge>Public</Badge>{/snippet}

<List
  variant="bordered"
  items={[
    {
      id: "infra",
      title: "infra",
      description: "Servers and DNS",
      href: "/repositories/infra/",
      leading: folder,
      trailing: privateBadge,
    },
    {
      id: "website",
      title: "website",
      description: "Blog and photos",
      href: "/repositories/website/",
      leading: folder,
      trailing: publicBadge,
    },
  ]}
/>
