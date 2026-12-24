<script lang="ts">
  import KeyTable from "$lib/components/KeyTable.svelte";
  import Page from "$lib/components/Page.svelte";
  import { createForm } from "$lib/forms.svelte";
  import {
    Alert,
    Button,
    CheckboxGroup,
    Code,
    EmptyState,
    Form,
    Grid,
    Section,
    Select,
    TextField,
  } from "@cofob/design-system-svelte";

  let { data, form } = $props();

  const createKeyForm = createForm();
</script>

<Page title="API keys">
  {#if form?.created}
    <Alert tone="success" title={`Copy the key ${form.created.name} now`}>
      <p>You cannot see it again.</p>
      <Code copyable="button" copyLabel="Copy the key">{form.created.token}</Code>
    </Alert>
  {/if}

  <Grid minColumnWidth="34rem" gap="xl" align="start">
    {#if data.keys.length > 0}
      <KeyTable keys={data.keys} now={data.now} />
    {:else}
      <EmptyState title="No API keys" description="Programs use a key to read and change your maps." />
    {/if}

    <Section
      layout="side-by-side"
      titleSize="md"
      title="New key"
      description={`${data.keys.length} of ${data.maxKeys} keys are in use.`}
    >
      <!-- A created key starts a new form with empty fields. -->
      {#key form?.created?.id}
        <Form
          method="POST"
          action="?/create"
          novalidate
          errors={form?.errors}
          pending={createKeyForm.pending}
          {@attach createKeyForm.attach}
        >
          <TextField
            label="Name"
            name="name"
            description="The program that uses the key"
            required
            value={form?.values?.name ?? ""}
          />
          <CheckboxGroup
            label="Permissions"
            name="scopes"
            options={data.scopes}
            value={form?.values?.scopes ?? []}
          />
          <Select
            label="Expires after"
            name="lifetime"
            options={data.lifetimes}
            value={form?.values?.lifetime ?? "90"}
          />
          <Button type="submit" loading={createKeyForm.pending}>Create key</Button>
        </Form>
      {/key}
    </Section>
  </Grid>
</Page>
