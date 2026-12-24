<script lang="ts">
  import { RichTextEditor } from "@cofob/design-system-editor/svelte";
  import "@cofob/design-system-editor/styles.css";

  const terms = `Read the **terms** before you start.

  | Plan | Storage |
  | --- | --- |
  | Basic | 5 GB |
  | Team | 50 GB |`;
</script>

<RichTextEditor id="terms" name="terms" label="Terms" defaultValue={terms} readonly />
