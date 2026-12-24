<script lang="ts">
  import { Button, Drawer, Stack, Text } from "@cofob/design-system-svelte";

  let cartOpen = $state(false);
  let views = $state(0);

  function changeOpen(next: boolean) {
    cartOpen = next;
    if (next) views += 1;
  }
</script>

<Stack gap="sm" align="center">
  <Text>Opened: {views}</Text>
  <Drawer open={cartOpen} onOpenChange={changeOpen} title="Cart">
    {#snippet trigger({ open, expanded, controls })}
      <Button
        variant="secondary"
        aria-haspopup="dialog"
        aria-controls={controls}
        aria-expanded={expanded}
        onclick={open}
      >
        Open cart
      </Button>
    {/snippet}
    <Text>The cart is empty.</Text>
    {#snippet footer()}
      <Button onclick={() => changeOpen(false)}>Continue shopping</Button>
    {/snippet}
  </Drawer>
</Stack>
