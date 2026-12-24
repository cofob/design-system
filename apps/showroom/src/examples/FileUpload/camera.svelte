<script lang="ts">
  import { FileUpload } from "@cofob/design-system-svelte";
</script>

<FileUpload
  label="Receipt"
  name="receipt"
  accept="image/*"
  prompt="Take or choose a photo"
  inputProps={{ capture: "environment" }}
/>
