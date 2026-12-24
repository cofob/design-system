<script lang="ts">
  import { Alert, Button, Stack } from "@cofob/design-system-svelte";
</script>

<Alert tone="danger" title="Build failed">
  <Stack gap="sm" align="start">
    2 of 214 tests failed.
    <Button size="sm" variant="secondary">Run again</Button>
  </Stack>
</Alert>
