<script lang="ts">
  import { NumberField, Stack } from "@cofob/design-system-svelte";
  import { MoveHorizontal } from "@lucide/svelte";
</script>

<Stack>
  <NumberField label="Angle" name="angle" unit="°" step={15} defaultValue={45} />
  <NumberField label="Width" name="width" unit="mm" showStepButtons={false} defaultValue={210}>
    {#snippet leading()}<MoveHorizontal />{/snippet}
  </NumberField>
</Stack>
