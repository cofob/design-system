<script lang="ts">
  import { Avatar, Inline, Link, Popover, Stack, Text } from "@cofob/design-system-svelte";
  import { url } from "$lib/references";
  import { workspace } from "$lib/store.svelte";
  import type { Person } from "$lib/types";
  import Presence from "./Presence.svelte";

  /** `label` is the text of the button that opens the card. */
  let { person, label }: { person: Person; label: string } = $props();

  const tasks = $derived(
    workspace.tasks.filter((task) => task.people.includes(person.id) && task.status !== "done").length,
  );
</script>

<Popover>
  {#snippet trigger({ toggle, expanded, controls })}
    <button
      class="cf-link mention"
      type="button"
      aria-controls={controls}
      aria-expanded={expanded}
      onclick={toggle}>{label}</button
    >
  {/snippet}
  <Stack gap="sm">
    <Inline gap="sm">
      <Avatar name={person.name} />
      <div>
        <strong>{person.name}</strong>
        <Text size="sm" tone="muted">{person.role}</Text>
      </div>
    </Inline>
    <Presence presence={person.presence} />
    <Link href={url(`/tasks/?person=${person.id}`)}
      >{tasks === 1 ? "1 open task" : `${tasks} open tasks`}</Link
    >
  </Stack>
</Popover>
