<script lang="ts">
  import { Button, DropdownMenu } from "@cofob/design-system-svelte";

  const people = [
    { id: "mira", label: "Mira" },
    { id: "jonas", label: "Jonas" },
  ];
</script>

<DropdownMenu label="People" items={people}>
  {#snippet trigger({ toggle, expanded, controls, id, onkeydown })}
    <Button
      {id}
      variant="secondary"
      aria-label="Show 2 people"
      aria-haspopup="menu"
      aria-controls={controls}
      aria-expanded={expanded}
      onclick={toggle}
      {onkeydown}
    >
      2
    </Button>
  {/snippet}
</DropdownMenu>
