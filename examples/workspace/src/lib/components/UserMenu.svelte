<script lang="ts">
  import {
    type MenuItem,
    Avatar,
    DropdownMenu,
    IconButton,
    toast,
    useConfirm,
  } from "@cofob/design-system-svelte";
  import { goto } from "$app/navigation";
  import { url } from "$lib/references";
  import { workspace } from "$lib/store.svelte";
  import type { Presence } from "$lib/types";

  const confirm = useConfirm();
  const presences: { id: Presence; label: string }[] = [
    { id: "online", label: "Online" },
    { id: "away", label: "Away" },
    { id: "offline", label: "Offline" },
  ];

  const items = $derived([
    {
      id: "presence",
      label: "Status",
      items: presences.map(({ id, label }) => ({
        id,
        label,
        type: "radio" as const,
        checked: workspace.you.presence === id,
      })),
    },
    {
      id: "test",
      label: "Test",
      items: [
        {
          id: "connection",
          label: "No connection",
          type: "checkbox" as const,
          checked: !workspace.connected,
        },
      ],
    },
    { id: "reset", label: "Reset all data", destructive: true },
  ]);

  async function select({ id }: MenuItem) {
    if (id === "connection") {
      workspace.connected = !workspace.connected;
    } else if (id === "reset") {
      const agreed = await confirm({
        title: "Reset all data?",
        description: "Your messages, notes, files, and tasks are deleted from this browser.",
        confirmLabel: "Reset",
        tone: "danger",
      });
      if (!agreed) return;
      workspace.reset();
      await goto(url("/"));
      toast("The sample data is back.");
    } else {
      workspace.you.presence = id as Presence;
    }
  }
</script>

<DropdownMenu {items} onSelect={select}>
  {#snippet trigger({ toggle, expanded, controls, id, onkeydown })}
    <IconButton
      label={`${workspace.you.name}, menu`}
      variant="ghost"
      {id}
      aria-haspopup="menu"
      aria-controls={controls}
      aria-expanded={expanded}
      onclick={toggle}
      {onkeydown}
    >
      <Avatar name={workspace.you.name} size="sm" alt="" />
    </IconButton>
  {/snippet}
</DropdownMenu>
