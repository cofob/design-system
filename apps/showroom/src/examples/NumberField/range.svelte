<script lang="ts">
  import { NumberField } from "@cofob/design-system-svelte";
</script>

<NumberField
  label="Port"
  name="port"
  description="From 1024 to 65535."
  min={1024}
  max={65535}
  defaultValue={8080}
/>
