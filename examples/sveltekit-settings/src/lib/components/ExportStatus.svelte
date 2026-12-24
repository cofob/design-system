<script lang="ts">
  import { resolve } from "$app/paths";
  import { enhanced } from "$lib/enhanced.svelte";
  import { createForm } from "$lib/forms.svelte";
  import type { ExportStatus } from "$lib/server/data-export";
  import { Alert, Button, Form, Link, Progress, Stack, Text, usePolling } from "@cofob/design-system-svelte";

  let { job }: { job: ExportStatus } = $props();

  const polling = usePolling<ExportStatus>(
    async (signal) => {
      const response = await fetch(resolve("/data/export"), { signal });
      if (!response.ok) throw new Error(`Status ${response.status}`);
      return response.json();
    },
    () => ({ interval: 700, enabled: !current.ready }),
  );
  const current: ExportStatus = $derived(polling.data?.id === job.id ? polling.data : job);

  const removeForm = createForm();
</script>

<Stack>
  {#if current.ready}
    <Text role="status">
      The export is ready. <Link href={resolve("/data/export/file")} download>Download the file</Link>
    </Text>
  {:else}
    <Progress label={`Export: ${current.step}`} value={current.progress} />
    {#if polling.error}
      <Alert tone="warning">The progress is not available. The page tries again.</Alert>
    {/if}
    {#if !enhanced.current}<Text><Link href={resolve("/data/")}>Update the progress</Link></Text>{/if}
  {/if}
  <Form method="POST" action="?/removeExport" pending={removeForm.pending} {@attach removeForm.attach}>
    <Button type="submit" variant="secondary" loading={removeForm.pending}>
      {current.ready ? "Delete the file" : "Cancel export"}
    </Button>
  </Form>
</Stack>
