<script lang="ts">
  import { Combobox, DateField, Grid, Select, Textarea, TextField } from "@cofob/design-system-svelte";
  import { workspace } from "$lib/store.svelte";
  import { areas, columns } from "$lib/tasks";
  import type { Task } from "$lib/types";

  /** The fields write directly to `task`. */
  let { task = $bindable(), error }: { task: Omit<Task, "id">; error?: string } = $props();
</script>

<TextField label="Title" bind:value={task.title} {error} />
<Textarea label="Description" bind:value={task.description} rows={3} autosize maxRows={10} />
<Grid columns={2} minColumnWidth="9rem" gap="md">
  <Select
    label="Status"
    options={columns.map(({ status, label }) => ({ value: status, label }))}
    bind:value={task.status}
  />
  <Select
    label="Area"
    options={areas.map(({ id, label }) => ({ value: id, label }))}
    bind:value={task.area}
  />
</Grid>
<Combobox
  label="People"
  multiple
  options={workspace.people.map(({ id, name }) => ({ value: id, label: name }))}
  value={task.people}
  onValueChange={(people) => (task.people = people)}
/>
<DateField label="Due date" bind:value={task.due} />
