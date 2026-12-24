<script lang="ts">
  import { Slider, Stack } from "@cofob/design-system-svelte";

  let size = $state(16);
</script>

<Stack>
  <Slider
    label="Font size"
    name="fontSize"
    min={12}
    max={24}
    value={size}
    onValueChange={(value) => (size = value)}
  />
  <span style:font-size={`${size}px`}>Field notes</span>
</Stack>
