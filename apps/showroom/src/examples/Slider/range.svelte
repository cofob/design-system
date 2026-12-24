<script lang="ts">
  import { Slider } from "@cofob/design-system-svelte";
</script>

<Slider
  label="Image quality"
  name="quality"
  defaultValue={80}
  min={10}
  max={100}
  step={10}
  formatValue={(value) => `${value}%`}
  hint="A lower quality makes smaller files."
/>
