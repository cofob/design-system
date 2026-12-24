<script lang="ts">
  import { DropdownMenu, IconButton, toast, type MenuItem } from "@cofob/design-system-svelte";
  import { Ellipsis } from "@lucide/svelte";
  import { goto } from "$app/navigation";
  import { paths, toPlainText, url } from "$lib/references";
  import { channels, workspace, YOU } from "$lib/store.svelte";

  let { id }: { id: string } = $props();

  const message = $derived(workspace.message(id));

  const items: MenuItem[] = [
    { id: "task", label: "Make a task" },
    { id: "note", label: "Save as a note" },
    { id: "link", label: "Copy link" },
  ];

  async function select(item: MenuItem) {
    if (!message) return;
    const text = toPlainText(message.text) || "Message";
    if (item.id === "task") {
      const channel = channels.find((entry) => entry.id === message.channel)?.id;
      const area = channel === "field-tests" ? "field" : channel === "general" ? "hardware" : channel;
      const task = workspace.addTask({
        title: text.length > 60 ? `${text.slice(0, 60).trimEnd()}…` : text,
        description: message.text,
        status: "todo",
        area: area ?? "hardware",
        people: [YOU],
        due: "",
        checklist: [],
        message: id,
      });
      await goto(url(paths.task(task)));
    } else if (item.id === "note") {
      await goto(url(paths.note(workspace.addNote(text.slice(0, 40), message.text))));
    } else {
      await navigator.clipboard.writeText(location.origin + url(paths.message(message.channel, id)));
      toast("Link copied.");
    }
  }
</script>

<DropdownMenu {items} onSelect={select}>
  {#snippet trigger({ toggle, expanded, controls, id: triggerId, onkeydown })}
    <IconButton
      label="Message actions"
      variant="ghost"
      size="xs"
      id={triggerId}
      aria-haspopup="menu"
      aria-controls={controls}
      aria-expanded={expanded}
      onclick={toggle}
      {onkeydown}
    >
      <Ellipsis aria-hidden="true" />
    </IconButton>
  {/snippet}
</DropdownMenu>
