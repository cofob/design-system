<script lang="ts">
  import { DateField, Inline } from "@cofob/design-system-svelte";

  let start = $state("2026-08-10");
  let end = $state("2026-08-14");
</script>

<Inline>
  <DateField
    label="Check-in"
    name="check-in"
    bind:value={start}
    onValueChange={(value) => {
      if (end && end < value) end = value;
    }}
  />
  <DateField label="Check-out" name="check-out" min={start} bind:value={end} />
</Inline>
