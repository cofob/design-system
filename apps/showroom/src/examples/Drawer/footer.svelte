<script lang="ts">
  import { Button, Checkbox, Drawer, Stack } from "@cofob/design-system-svelte";
</script>

<Drawer title="Filters" description="Choose which notes to show.">
  {#snippet trigger({ open, expanded, controls })}
    <Button
      variant="secondary"
      aria-haspopup="dialog"
      aria-controls={controls}
      aria-expanded={expanded}
      onclick={open}
    >
      Open filters
    </Button>
  {/snippet}
  <Stack gap="md">
    <Checkbox name="drafts" label="Drafts" />
    <Checkbox name="archived" label="Archived notes" />
  </Stack>
  {#snippet footer()}
    <!-- A form with method="dialog" closes the drawer natively. -->
    <form method="dialog">
      <Button type="submit">Show results</Button>
    </form>
  {/snippet}
</Drawer>
