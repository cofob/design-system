<script lang="ts">
  import ExportStatus from "$lib/components/ExportStatus.svelte";
  import Page from "$lib/components/Page.svelte";
  import { createForm } from "$lib/forms.svelte";
  import { formatDate } from "@cofob/design-system-css";
  import { Button, CheckboxGroup, Form, Grid, Section, Text, TextField } from "@cofob/design-system-svelte";

  let { data, form } = $props();

  const exportForm = createForm();
  const deleteForm = createForm();
</script>

<Page title="Data">
  <Grid minColumnWidth="34rem" gap="xl" align="start">
    <Section
      layout="side-by-side"
      titleSize="md"
      title="Export"
      description="One JSON file with the parts that you select."
    >
      {#if data.job}
        <ExportStatus job={data.job} />
      {:else}
        <Form
          method="POST"
          action="?/export"
          errors={form?.form === "export" ? form.errors : undefined}
          pending={exportForm.pending}
          {@attach exportForm.attach}
        >
          <CheckboxGroup
            label="Parts"
            name="parts"
            options={data.exportParts}
            defaultValue={data.exportParts.map(({ value }) => value)}
          />
          <Button type="submit" loading={exportForm.pending}>Start export</Button>
        </Form>
      {/if}
    </Section>

    <Section
      layout="side-by-side"
      titleSize="md"
      title="Delete the account"
      description={`The data stays for ${data.graceDays} days. You can change your mind in this time.`}
    >
      {#if data.deletionAt}
        <Text
          >The deletion is on {formatDate(data.deletionAt)}. The button to stop it is at the top of the page.</Text
        >
      {:else}
        <Form
          method="POST"
          action="?/deleteAccount"
          novalidate
          errors={form?.form === "delete" ? form.errors : undefined}
          pending={deleteForm.pending}
          {@attach deleteForm.attach}
        >
          <TextField
            label="Your email address"
            name="email"
            type="email"
            autocomplete="off"
            description={`Enter ${data.email} to confirm.`}
            required
          />
          <Button type="submit" variant="danger" loading={deleteForm.pending}>Delete the account</Button>
        </Form>
      {/if}
    </Section>
  </Grid>
</Page>
