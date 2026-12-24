<script lang="ts">
  import LanguagesField from "$lib/components/LanguagesField.svelte";
  import LinksFields from "$lib/components/LinksFields.svelte";
  import Page from "$lib/components/Page.svelte";
  import PhotoField from "$lib/components/PhotoField.svelte";
  import TimeZoneField from "$lib/components/TimeZoneField.svelte";
  import { createForm } from "$lib/forms.svelte";
  import { trackUnsaved } from "$lib/unsaved.svelte";
  import { tick } from "svelte";
  import {
    Button,
    DateField,
    Form,
    Grid,
    Section,
    Stack,
    Textarea,
    TextField,
  } from "@cofob/design-system-svelte";

  let { data, form } = $props();

  // After an error the server returns the rejected values, so the form also keeps them without JavaScript.
  const values = $derived(form?.values ?? data.profile);
  let photos = $state<File[]>([]);

  const unsaved = trackUnsaved();
  const profileForm = createForm({
    async onSaved() {
      photos = [];
      await tick();
      unsaved.reset();
    },
  });
</script>

<Page title="Profile">
  <!-- `novalidate` lets the server show all errors in the same place, with and without JavaScript. -->
  <Form
    method="POST"
    enctype="multipart/form-data"
    novalidate
    summary="The profile is not saved"
    errors={form?.errors}
    pending={profileForm.pending}
    {@attach profileForm.attach}
    {@attach unsaved.attach}
  >
    <Grid minColumnWidth="34rem" gap="xl" align="start">
      <Section
        layout="side-by-side"
        titleSize="md"
        title="Identity"
        description="Everybody with access to your maps sees this."
      >
        <Stack>
          <PhotoField
            name={data.profile.name}
            photo={data.profile.photo}
            maxSize={data.limits.photoBytes}
            bind:files={photos}
          />
          <TextField label="Name" name="name" autocomplete="name" required value={values.name} />
          <Textarea label="Bio" name="bio" maxlength={data.limits.bio} showCount value={values.bio} />
          <LinksFields links={values.links} max={data.limits.links} />
        </Stack>
      </Section>

      <Section layout="side-by-side" titleSize="md" title="Personal" description="Only you see this.">
        <Stack>
          <DateField
            label="Birth date"
            name="birthDate"
            autocomplete="bday"
            max={new Date(data.now).toISOString().slice(0, 10)}
            value={values.birthDate}
          />
          <TimeZoneField value={values.timeZone} zones={data.timeZones} now={data.now} />
          <LanguagesField value={values.languages} max={data.limits.languages} />
          <div><Button type="submit" loading={profileForm.pending}>Save</Button></div>
        </Stack>
      </Section>
    </Grid>
  </Form>
</Page>
