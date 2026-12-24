<script lang="ts">
  import { Button, Dialog, Inline, Text } from "@cofob/design-system-svelte";

  const sizes = [
    { size: "sm", title: "Small" },
    { size: "md", title: "Medium" },
    { size: "lg", title: "Large" },
  ] as const;
</script>

<Inline gap="sm">
  {#each sizes as { size, title } (size)}
    <Dialog {size} {title}>
      {#snippet trigger({ open, expanded, controls })}
        <Button
          variant="secondary"
          aria-haspopup="dialog"
          aria-controls={controls}
          aria-expanded={expanded}
          onclick={open}>{title}</Button
        >
      {/snippet}
      <Text>Version 2.4, released on 14 July.</Text>
    </Dialog>
  {/each}
</Inline>
