<script lang="ts">
  import { FieldRow, NumberField } from "@cofob/design-system-svelte";
</script>

<FieldRow label="Size in centimeters">
  <NumberField aria-label="Width" defaultValue={80} />
  <NumberField aria-label="Height" defaultValue={200} />
</FieldRow>
