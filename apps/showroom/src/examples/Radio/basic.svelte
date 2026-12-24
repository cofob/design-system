<script lang="ts">
  import { Radio } from "@cofob/design-system-svelte";
</script>

<fieldset class="cf-radio-group">
  <legend class="cf-radio-group__legend">Export format</legend>
  <div class="cf-radio-group__options">
    <Radio name="format" value="csv" label="CSV" defaultChecked />
    <Radio name="format" value="json" label="JSON" description="Keeps nested data." />
  </div>
</fieldset>
