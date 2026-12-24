<script lang="ts">
  import { Button, FileUpload, Stack } from "@cofob/design-system-svelte";
</script>

<form onsubmit={(event) => event.preventDefault()}>
  <Stack>
    <FileUpload label="Data" name="data" accept=".csv" prompt="Choose a CSV file" required />
    <Button type="submit">Import</Button>
  </Stack>
</form>
