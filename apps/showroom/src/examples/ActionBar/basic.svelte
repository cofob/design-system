<script lang="ts">
  import { ActionBar, Button, Form, Text, TextField } from "@cofob/design-system-svelte";

  const saved = { name: "Kitchen", place: "Ground floor", owner: "Ada", note: "" };
  let room = $state({ ...saved });
  const changed = $derived(JSON.stringify(room) !== JSON.stringify(saved));
</script>

<Form
  aria-label="Room"
  onsubmit={(event) => event.preventDefault()}
  style="inline-size: 100%; block-size: 16rem; overflow-y: auto"
>
  <TextField label="Name" bind:value={room.name} />
  <TextField label="Place" bind:value={room.place} />
  <TextField label="Owner" bind:value={room.owner} />
  <TextField label="Note" bind:value={room.note} />
  <ActionBar>
    <Text size="sm" tone="muted" role="status">{changed ? "Not saved" : "No changes"}</Text>
    {#snippet actions()}
      <Button variant="secondary" disabled={!changed} onclick={() => (room = { ...saved })}>Discard</Button>
      <Button type="submit" disabled={!changed}>Save</Button>
    {/snippet}
  </ActionBar>
</Form>
