<script lang="ts">
  import { Button, Dialog, Stack, Text } from "@cofob/design-system-svelte";

  const releases = Array.from({ length: 24 }, (_, index) => 24 - index);
</script>

<Dialog fullScreenOnMobile title="Releases">
  {#snippet trigger({ open, expanded, controls })}
    <Button
      variant="secondary"
      aria-haspopup="dialog"
      aria-controls={controls}
      aria-expanded={expanded}
      onclick={open}>Releases</Button
    >
  {/snippet}
  <Stack gap="sm">
    {#each releases as release (release)}<Text>Version 2.{release}</Text>{/each}
  </Stack>
  {#snippet footer()}
    <form method="dialog"><Button type="submit">Done</Button></form>
  {/snippet}
</Dialog>
