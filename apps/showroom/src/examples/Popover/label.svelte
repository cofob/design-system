<script lang="ts">
  import { Button, Popover } from "@cofob/design-system-svelte";
</script>

<Popover>
  {#snippet trigger({ toggle, expanded, controls })}
    <Button
      variant="secondary"
      aria-label="Show 2 warnings"
      aria-controls={controls}
      aria-expanded={expanded}
      onclick={toggle}>2</Button
    >
  {/snippet}
  Two links do not work.
</Popover>
