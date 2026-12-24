<script lang="ts">
  import { FileUpload, Stack, Text } from "@cofob/design-system-svelte";

  let files = $state<File[]>([]);
</script>

<Stack gap="sm">
  <FileUpload label="Logs" name="logs" multiple {files} onFilesChange={(next) => (files = [...next])} />
  <Text>Files: {files.length}</Text>
</Stack>
