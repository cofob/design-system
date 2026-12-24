<script lang="ts">
  import { Button, Dialog, Stack, Text, TextField } from "@cofob/design-system-svelte";

  let dialogOpen = $state(false);
  let name = $state("Field notes");

  function save(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault();
    name = String(new FormData(event.currentTarget).get("name"));
    dialogOpen = false;
  }
</script>

<Stack gap="sm" align="center">
  <Text>Name: {name}</Text>
  <Dialog open={dialogOpen} onOpenChange={(open) => (dialogOpen = open)} title="Rename project">
    {#snippet trigger({ open, expanded, controls })}
      <Button
        variant="secondary"
        aria-haspopup="dialog"
        aria-controls={controls}
        aria-expanded={expanded}
        onclick={open}
      >
        Rename
      </Button>
    {/snippet}
    <form id="rename-project" onsubmit={save}>
      <TextField label="Name" name="name" defaultValue={name} required />
    </form>
    {#snippet footer()}
      <Button type="submit" form="rename-project">Save</Button>
    {/snippet}
  </Dialog>
</Stack>
