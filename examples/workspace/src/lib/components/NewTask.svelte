<script lang="ts">
  import { goto } from "$app/navigation";
  import { Button, Dialog, Stack, toast } from "@cofob/design-system-svelte";
  import { paths, url } from "$lib/references";
  import { workspace, YOU } from "$lib/store.svelte";
  import type { Task } from "$lib/types";
  import TaskFields from "./TaskFields.svelte";

  let { onClose }: { onClose: () => Promise<void> } = $props();

  let task = $state<Omit<Task, "id">>({
    title: "",
    description: "",
    status: "todo",
    area: "hardware",
    people: [YOU],
    due: "",
    checklist: [],
  });
  let checked = $state(false);

  async function create(event: SubmitEvent) {
    event.preventDefault();
    checked = true;
    if (!task.title.trim()) return;
    const id = workspace.addTask($state.snapshot(task));
    await onClose();
    toast({ title: "Task added", action: { label: "Open", onClick: () => void goto(url(paths.task(id))) } });
  }
</script>

{#snippet footer()}
  <Button variant="secondary" onclick={() => void onClose()}>Cancel</Button>
  <Button type="submit" form="new-task">Add</Button>
{/snippet}

<Dialog defaultOpen title="New task" onOpenChange={(open) => !open && void onClose()} {footer}>
  <form id="new-task" onsubmit={create} novalidate>
    <Stack gap="md">
      <TaskFields bind:task error={checked && !task.title.trim() ? "Write a title." : undefined} />
    </Stack>
  </form>
</Dialog>
