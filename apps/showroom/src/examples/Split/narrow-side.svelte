<script lang="ts">
  import { Split, Text } from "@cofob/design-system-svelte";
</script>

<Split narrowSide="hidden" sidePosition="end">
  {#snippet side()}<Text tone="muted">Written by Ada in May</Text>{/snippet}
  <Text>The old printer works again. It needed a new belt.</Text>
</Split>
