<script lang="ts">
  import { FileUpload } from "@cofob/design-system-svelte";

  const contract = new File(["Contract"], "contract.txt", { type: "text/plain" });
</script>

<FileUpload
  label="Contract"
  name="contract"
  defaultFiles={[contract]}
  labels={{ remove: "Delete" }}
  removeLabel={(file) => `Delete ${file.name}`}
/>
