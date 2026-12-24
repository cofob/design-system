<script lang="ts">
  import { Avatar, Badge, Listbox, type ListboxItem } from "@cofob/design-system-svelte";

  const items: ListboxItem[] = [
    {
      id: "ada",
      label: "Ada Reyes",
      description: "The drawings are ready. Can you look at the second page?",
      leading: avatar,
      meta: "09:41",
      trailing: unread,
    },
    { id: "noor", label: "Noor Haddad", description: "Thank you!", leading: avatar, meta: "Mon" },
  ];
</script>

{#snippet avatar({ label }: ListboxItem)}<Avatar name={label} alt="" />{/snippet}
{#snippet unread()}<Badge tone="accent">2</Badge>{/snippet}

<Listbox label="Mail" defaultValue={["ada"]} {items} />
