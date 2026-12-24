<script lang="ts">
  import { Slider } from "@cofob/design-system-svelte";
</script>

<Slider
  label="Balance"
  name="balance"
  min={-1}
  max={1}
  step={0.1}
  showValue={false}
  containerClass="player-balance"
/>
