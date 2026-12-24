<script lang="ts">
  import { Badge } from "@cofob/design-system-svelte";
  import { formatDay, isoDate } from "$lib/time";
  import type { Task } from "$lib/types";

  let { task }: { task: Task } = $props();

  const today = isoDate(new Date());
  const late = $derived(task.due < today && task.status !== "done");
</script>

{#if task.due}
  <Badge size="sm" tone={late ? "danger" : "neutral"}>
    {late ? "Late: " : ""}{task.due === today ? "Today" : formatDay(task.due)}
  </Badge>
{/if}
