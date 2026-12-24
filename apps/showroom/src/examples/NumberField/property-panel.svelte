<script lang="ts">
  import { NumberField } from "@cofob/design-system-svelte";

  const position = { X: 1.25, Y: -12.5, Z: 0 };
</script>

<div
  role="group"
  aria-label="Position"
  data-density="dense"
  style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; max-inline-size: 256px"
>
  {#each Object.entries(position) as [axis, value] (axis)}
    <NumberField
      aria-label={`Position ${axis}`}
      size="sm"
      unit="m"
      showStepButtons={false}
      scrub
      calculate
      step={0.1}
      maximumFractionDigits={3}
      defaultValue={value}
    >
      {#snippet leading()}{axis}{/snippet}
    </NumberField>
  {/each}
</div>
