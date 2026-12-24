<script lang="ts">
  import { Textarea } from "@cofob/design-system-svelte";
</script>

<Textarea
  label="Release notes"
  name="notes"
  rows={6}
  description="Markdown is supported."
  defaultValue="Fixes keyboard focus in the menu."
/>
