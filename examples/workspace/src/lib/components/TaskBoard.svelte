<script lang="ts">
  import { Board, Inline, Text } from "@cofob/design-system-svelte";
  import { paths, url } from "$lib/references";
  import { workspace } from "$lib/store.svelte";
  import { areaLabel, checklistProgress, columns } from "$lib/tasks";
  import type { Task, TaskStatus } from "$lib/types";
  import DueDate from "./DueDate.svelte";
  import People from "./People.svelte";

  let { tasks }: { tasks: Task[] } = $props();

  const board = $derived(
    columns.map(({ status, label }) => ({
      id: status,
      label,
      items: tasks
        .filter((task) => task.status === status)
        .map((task) => ({
          id: task.id,
          label: task.title || "Task without a title",
          href: url(paths.task(task.id)),
          task,
        })),
    })),
  );
</script>

<Board
  columns={board}
  empty="No tasks"
  onMove={({ id, column, before }) => workspace.moveTask(id, column as TaskStatus, before ?? undefined)}
>
  {#snippet children({ task })}
    {@const progress = checklistProgress(task)}
    <Text size="sm" tone="muted">
      {areaLabel(task.area)}{progress.total > 0 ? `, ${progress.done} of ${progress.total} steps` : ""}
    </Text>
    {#if task.people.length > 0 || task.due}
      <Inline justify="between"><People ids={task.people} /><DueDate {task} /></Inline>
    {/if}
  {/snippet}
</Board>
