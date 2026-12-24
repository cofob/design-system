<script lang="ts">
  import { IconButton, Popover } from "@cofob/design-system-svelte";
  import { Info } from "@lucide/svelte";
</script>

<Popover>
  {#snippet trigger({ toggle, expanded, controls })}
    <IconButton label="About drafts" aria-controls={controls} aria-expanded={expanded} onclick={toggle}>
      <Info aria-hidden="true" />
    </IconButton>
  {/snippet}
  Only you can see drafts.
</Popover>
