<script lang="ts">
  import { NumberField } from "@cofob/design-system-svelte";
</script>

<NumberField
  label="Blur"
  description="Drag the label. Shift is faster."
  name="blur"
  unit="px"
  scrub
  min={0}
  defaultValue={12}
/>
