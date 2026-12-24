<script lang="ts">
  import { Avatar, Button, List, type ListItem } from "@cofob/design-system-svelte";

  let members = $state([
    { id: "ada", name: "Ada Lovelace", role: "Owner" },
    { id: "alan", name: "Alan Turing", role: "Editor" },
  ]);
</script>

{#snippet avatar({ title }: ListItem)}<Avatar name={String(title)} alt="" />{/snippet}
{#snippet remove({ id, title }: ListItem)}
  <Button
    variant="secondary"
    size="sm"
    aria-label={`Remove ${title}`}
    onclick={() => (members = members.filter((member) => member.id !== id))}
  >
    Remove
  </Button>
{/snippet}

<List
  aria-label="Members"
  items={members.map((member) => ({
    id: member.id,
    title: member.name,
    description: member.role,
    href: `/members/${member.id}/`,
    leading: avatar,
    trailing: remove,
  }))}
/>
