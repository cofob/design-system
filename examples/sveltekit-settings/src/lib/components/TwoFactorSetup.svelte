<script lang="ts">
  import { createForm } from "$lib/forms.svelte";
  import { createCode } from "$lib/totp";
  import {
    Button,
    Code,
    Disclosure,
    Form,
    Grid,
    Inline,
    Link,
    Split,
    Stack,
    Text,
    TextField,
    usePolling,
    type FormErrors,
  } from "@cofob/design-system-svelte";
  import QrCode from "./QrCode.svelte";

  interface Props {
    setup: { secret: string; address: string; sampleCode: string; step: string };
    errors?: FormErrors;
  }

  let { setup, errors }: Props = $props();

  const confirmForm = createForm();
  const cancelForm = createForm();
  // The code changes every 30 seconds.
  const current = usePolling(() => createCode(setup.secret), { interval: 2_000 });
</script>

{#if setup.step === "scan"}
  <Split sideWidth="12rem">
    {#snippet side()}
      <QrCode text={setup.address} label="QR code for the authenticator app" />
    {/snippet}
    <Stack>
      <Text>Scan the code with the app. If you cannot scan it, enter this key in the app:</Text>
      <Text
        ><Code copyable="button" copyLabel="Copy the key" copyValue={setup.secret}
          >{setup.secret.match(/.{4}/g)?.join(" ")}</Code
        ></Text
      >
      <Text><Link href="?step=confirm">Next: enter a code</Link></Text>
    </Stack>
  </Split>
{:else}
  <Grid minColumnWidth="34rem" gap="xl" align="start">
    <Form
      method="POST"
      action="?/confirm&step=confirm"
      novalidate
      {errors}
      pending={confirmForm.pending}
      {@attach confirmForm.attach}
    >
      <TextField
        label="Code from the app"
        name="code"
        inputmode="numeric"
        autocomplete="one-time-code"
        maxlength={7}
        required
      />
      <Inline>
        <Button type="submit" loading={confirmForm.pending}>Confirm</Button>
        <Link href="?step=scan">Back</Link>
      </Inline>
    </Form>

    <Disclosure heading="I have no app at hand">
      <Text
        >The app would show <Code>{current.data ?? setup.sampleCode}</Code> now. This sample page can tell you.</Text
      >
    </Disclosure>
  </Grid>
{/if}
<Form method="POST" action="?/cancel" pending={cancelForm.pending} {@attach cancelForm.attach}>
  <Button type="submit" variant="secondary">Cancel setup</Button>
</Form>
