<script lang="ts">
  import { Field } from "@cofob/design-system-svelte";
</script>

<Field label="Guests" forId="guests" error="Enter a number from 1 to 8.">
  <input
    class="cf-input"
    id="guests"
    name="guests"
    type="number"
    min={1}
    max={8}
    value={12}
    aria-invalid="true"
    aria-describedby="guests-error"
  />
</Field>
