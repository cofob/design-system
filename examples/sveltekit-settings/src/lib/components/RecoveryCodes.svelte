<script lang="ts">
  import { resolve } from "$app/paths";
  import { Alert, CodeBlock, Grid, Link, Stack, Text } from "@cofob/design-system-svelte";

  let { codes }: { codes: readonly string[] } = $props();
</script>

<Grid minColumnWidth="34rem" gap="xl" align="start">
  <Alert tone="warning" title="Save these codes now">
    You cannot see them again. Each code works one time if you do not have your phone.
  </Alert>

  <Stack>
    <CodeBlock code={codes.join("\n")} copyLabel="Copy codes" aria-label="Recovery codes" />
    <Text><Link href={resolve("/security/")}>I saved the codes</Link></Text>
  </Stack>
</Grid>
