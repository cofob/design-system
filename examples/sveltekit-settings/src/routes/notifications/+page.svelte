<script lang="ts">
  import { resolve } from "$app/paths";
  import NotificationMatrix from "$lib/components/NotificationMatrix.svelte";
  import Page from "$lib/components/Page.svelte";
  import { enhanced } from "$lib/enhanced.svelte";
  import { createForm } from "$lib/forms.svelte";
  import { trackUnsaved } from "$lib/unsaved.svelte";
  import {
    Button,
    Form,
    Grid,
    Link,
    RadioGroup,
    Section,
    Stack,
    Switch,
    Text,
    TimeField,
  } from "@cofob/design-system-svelte";

  let { data, form } = $props();

  const values = $derived(form?.values ?? data.notifications);
  let quiet = $derived(values.quiet.enabled);

  const unsaved = trackUnsaved();
  const settingsForm = createForm({ onSaved: unsaved.reset });
</script>

<Page title="Notifications">
  <Form
    method="POST"
    novalidate
    errors={form?.errors}
    pending={settingsForm.pending}
    {@attach settingsForm.attach}
    {@attach unsaved.attach}
  >
    <Grid minColumnWidth="34rem" gap="xl" align="start">
      <Section layout="side-by-side" titleSize="md" title="Events" description="Where each message arrives.">
        <NotificationMatrix events={data.events} channels={data.channels} matrix={values.matrix} />
      </Section>
      <Stack gap="xl">
        <Section
          layout="side-by-side"
          titleSize="md"
          title="Quiet hours"
          description="Messages wait until the end. Security messages always arrive."
        >
          <Stack>
            <Switch label="Hold messages at night" name="quiet" bind:checked={quiet} />
            <Grid columns={2}>
              <TimeField
                label="From"
                name="quietFrom"
                value={values.quiet.from}
                disabled={enhanced.current && !quiet}
              />
              <TimeField
                label="To"
                name="quietTo"
                value={values.quiet.to}
                disabled={enhanced.current && !quiet}
              />
            </Grid>
            <Text size="sm" tone="muted">
              Times are in {data.timeZone.replaceAll("_", " ")}.
              <Link href={resolve("/profile/")}>Change the time zone</Link>
            </Text>
          </Stack>
        </Section>
        <Section
          layout="side-by-side"
          titleSize="md"
          title="Summary"
          description="One email with everything that is new."
        >
          <Stack>
            <RadioGroup label="Frequency" name="digest" options={data.digests} value={values.digest} />
            <div><Button type="submit" loading={settingsForm.pending}>Save</Button></div>
          </Stack>
        </Section>
      </Stack></Grid
    >
  </Form>
</Page>
