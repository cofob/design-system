<script lang="ts">
  import { Button, Inline } from "@cofob/design-system-svelte";
  import { ArrowRight, Save } from "@lucide/svelte";
</script>

<Inline gap="sm">
  <Button>
    {#snippet leading()}<Save aria-hidden="true" />{/snippet}
    Save
  </Button>
  <Button variant="secondary">
    Next
    {#snippet trailing()}<ArrowRight aria-hidden="true" />{/snippet}
  </Button>
  <Button variant="secondary">
    {#snippet leading()}<span class="cf-icon" aria-hidden="true">★</span>{/snippet}
    Star
    {#snippet trailing()}<span class="cf-icon" aria-hidden="true">12</span>{/snippet}
  </Button>
</Inline>
