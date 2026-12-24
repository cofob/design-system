<script lang="ts">
  import { resolve } from "$app/paths";
  import Page from "$lib/components/Page.svelte";
  import RecoveryCodes from "$lib/components/RecoveryCodes.svelte";
  import TwoFactorSetup from "$lib/components/TwoFactorSetup.svelte";
  import { createForm } from "$lib/forms.svelte";
  import { formatDate } from "@cofob/design-system-css";
  import { Button, Form, Inline, Stack, Stepper, Text } from "@cofob/design-system-svelte";

  let { data, form } = $props();

  const startForm = createForm();
  const codesForm = createForm({
    confirm: {
      title: "Create new recovery codes?",
      description: "The old codes stop working.",
      confirmLabel: "Create codes",
    },
  });
  const offForm = createForm({
    confirm: {
      title: "Turn off two-factor authentication?",
      description: "Only the password then protects this account.",
      confirmLabel: "Turn off",
      tone: "danger",
    },
  });

  const steps = [
    { id: "scan", label: "Scan the code" },
    { id: "confirm", label: "Enter a code" },
    { id: "codes", label: "Save recovery codes" },
  ];
  const step = $derived(form?.setupDone ? "codes" : data.setup?.step);
</script>

<Page title="Two-factor authentication" parents={[{ label: "Security", href: resolve("/security/") }]}>
  {#if step}<Stepper label="Setup" items={steps} currentStep={step} />{/if}

  {#if form?.codes}
    <RecoveryCodes codes={form.codes} />
  {:else if data.setup}
    <TwoFactorSetup setup={data.setup} errors={form?.errors} />
  {:else if data.enabledAt}
    <Stack>
      <Text>
        On since {formatDate(data.enabledAt)}. {data.codesLeft} recovery codes are left.
      </Text>
      <Inline>
        <Form method="POST" action="?/newCodes" pending={codesForm.pending} {@attach codesForm.attach}>
          <Button type="submit" variant="secondary" loading={codesForm.pending}>New recovery codes</Button>
        </Form>
        <Form method="POST" action="?/turnOff" pending={offForm.pending} {@attach offForm.attach}>
          <Button type="submit" variant="danger" loading={offForm.pending}>Turn off</Button>
        </Form>
      </Inline>
    </Stack>
  {:else}
    <Stack>
      <Text>
        You need an app that creates one-time codes, for example a password manager. The setup has three
        steps.
      </Text>
      <Form method="POST" action="?/start" pending={startForm.pending} {@attach startForm.attach}>
        <Button type="submit" loading={startForm.pending}>Start setup</Button>
      </Form>
    </Stack>
  {/if}
</Page>
