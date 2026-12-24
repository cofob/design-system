<script lang="ts">
  import { Button, CommandPalette } from "@cofob/design-system-svelte";

  const people = [
    { id: "anna", label: "Anna Berg" },
    { id: "marta", label: "Marta Costa" },
    { id: "omar", label: "Omar Haddad" },
  ];

  async function searchPeople(query: string) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    const commands = people.filter(({ label }) => label.toLowerCase().includes(query.toLowerCase()));
    return [{ id: "people", label: "People", commands }];
  }
</script>

<CommandPalette
  label="People"
  placeholder="Name"
  emptyLabel="No people found"
  loadingLabel="Loading people"
  errorLabel="Could not load people"
  search={searchPeople}
>
  {#snippet trigger({ open, expanded, controls })}
    <Button
      variant="secondary"
      aria-haspopup="dialog"
      aria-controls={controls}
      aria-expanded={expanded}
      onclick={open}
    >
      Find people
    </Button>
  {/snippet}
</CommandPalette>
