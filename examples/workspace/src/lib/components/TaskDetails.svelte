<script lang="ts">
  import {
    Button,
    Checkbox,
    IconButton,
    Inline,
    Link,
    Progress,
    Stack,
    TextField,
    toast,
  } from "@cofob/design-system-svelte";
  import { Trash2, X } from "@lucide/svelte";
  import { paths, url } from "$lib/references";
  import { workspace } from "$lib/store.svelte";
  import { checklistProgress } from "$lib/tasks";
  import type { Task } from "$lib/types";
  import SidePanel from "./SidePanel.svelte";
  import TaskFields from "./TaskFields.svelte";

  let { task, onClose }: { task: Task; onClose: () => Promise<void> } = $props();

  let step = $state("");

  const progress = $derived(checklistProgress(task));
  const message = $derived(task.message ? workspace.message(task.message) : undefined);

  function addStep(event: SubmitEvent) {
    event.preventDefault();
    if (!step.trim()) return;
    task.checklist.push({ id: crypto.randomUUID(), text: step.trim(), done: false });
    step = "";
  }

  async function remove() {
    const restore = workspace.deleteTask(task.id);
    await onClose();
    toast({ title: "Task deleted", action: { label: "Undo", onClick: restore } });
  }
</script>

{#snippet footer()}
  <Button variant="ghost" onclick={() => void remove()}>
    {#snippet leading()}<Trash2 aria-hidden="true" />{/snippet}
    Delete
  </Button>
  {#if task.status === "done"}
    <Button variant="secondary" onclick={() => workspace.moveTask(task.id, "todo")}>Open again</Button>
  {:else}
    <Button onclick={() => workspace.moveTask(task.id, "done")}>Mark as done</Button>
  {/if}
{/snippet}

<SidePanel title="Task" {onClose} {footer}>
  <Stack gap="lg">
    <TaskFields {task} error={task.title.trim() ? undefined : "Write a title."} />
    <Stack gap="sm">
      {#if progress.total > 0}
        <Progress
          label="Steps"
          value={(progress.done / progress.total) * 100}
          valueLabel={`${progress.done} of ${progress.total}`}
          showValue
        />
      {/if}
      {#each task.checklist as item (item.id)}
        <Inline justify="between" gap="sm" wrap={false}>
          <Checkbox label={item.text} bind:checked={item.done} />
          <IconButton
            label={`Remove ${item.text}`}
            variant="ghost"
            size="sm"
            onclick={() => (task.checklist = task.checklist.filter(({ id }) => id !== item.id))}
          >
            <X aria-hidden="true" />
          </IconButton>
        </Inline>
      {/each}
      <form onsubmit={addStep}>
        <Inline gap="sm" align="end" wrap={false}>
          <TextField label="New step" bind:value={step} />
          <Button type="submit" variant="secondary">Add</Button>
        </Inline>
      </form>
    </Stack>
    {#if message}
      <Link href={url(paths.message(message.channel, message.id))}>
        Message from {workspace.person(message.author).name} in {message.channel}
      </Link>
    {/if}
  </Stack>
</SidePanel>
