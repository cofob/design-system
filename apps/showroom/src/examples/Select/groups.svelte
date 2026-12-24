<script lang="ts">
  import { Select } from "@cofob/design-system-svelte";
</script>

<Select label="Font" name="font">
  <optgroup label="Sans serif">
    <option value="manrope">Manrope</option>
    <option value="inter">Inter</option>
  </optgroup>
  <optgroup label="Monospace">
    <option value="plex-mono">IBM Plex Mono</option>
  </optgroup>
</Select>
