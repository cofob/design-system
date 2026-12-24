<script lang="ts">
  import { resolve } from "$app/paths";
  import Page from "$lib/components/Page.svelte";
  import PasswordFields from "$lib/components/PasswordFields.svelte";
  import { createForm } from "$lib/forms.svelte";
  import { formatDate } from "@cofob/design-system-css";
  import {
    type ListItem,
    Badge,
    Button,
    Checkbox,
    Form,
    Grid,
    Inline,
    Link,
    List,
    RelativeTime,
    Section,
    Stack,
    Text,
  } from "@cofob/design-system-svelte";

  let { data, form } = $props();

  const passwordForm = createForm();
  const signOutForm = createForm();
  const othersForm = createForm({
    confirm: {
      title: "Sign out all other devices?",
      description: "You stay signed in on this device.",
      confirmLabel: "Sign out",
      tone: "danger",
    },
  });

  const items = $derived(
    data.sessions.map((session) => ({ id: session.id, title: session.device, description, trailing })),
  );
  const getSession = (item: ListItem) => data.sessions.find(({ id }) => id === item.id)!;
</script>

{#snippet description(item: ListItem)}
  {@const session = getSession(item)}
  {session.place}{#if !session.current}, <RelativeTime value={session.lastActive} now={data.now} />{/if}
{/snippet}

{#snippet trailing(item: ListItem)}
  {@const session = getSession(item)}
  {#if session.current}
    <Badge tone="success">This device</Badge>
  {:else}
    <Form method="POST" action="?/signOut" pending={signOutForm.pending} {@attach signOutForm.attach}>
      <input type="hidden" name="id" value={session.id} />
      <Button type="submit" size="sm" variant="secondary" aria-label={`Sign out ${session.device}`}>
        Sign out
      </Button>
    </Form>
  {/if}
{/snippet}

<Page title="Security">
  <Grid minColumnWidth="34rem" gap="xl" align="start"
    ><Stack gap="xl">
      <Section
        layout="side-by-side"
        titleSize="md"
        title="Password"
        description={`Last change ${formatDate(data.passwordChangedAt)}.`}
      >
        <!-- A new password is a new form, so the fields are empty after a change. -->
        {#key data.passwordChangedAt}
          <Form
            method="POST"
            action="?/password"
            novalidate
            errors={form?.errors}
            pending={passwordForm.pending}
            {@attach passwordForm.attach}
          >
            <input type="hidden" name="username" autocomplete="username" value={data.email} />
            <PasswordFields
              name={data.name}
              currentHint={`This sample account has ${data.samplePassword}.`}
            />
            <Checkbox name="signOutOthers" label="Sign out all other devices" defaultChecked />
            <Button type="submit" loading={passwordForm.pending}>Change password</Button>
          </Form>
        {/key}
      </Section>
      <Section
        layout="side-by-side"
        titleSize="md"
        title="Two-factor authentication"
        description="A code from your phone after the password."
      >
        <Inline justify="between">
          {#if data.twoFactorSince}
            <Inline gap="sm">
              <Badge tone="success">On</Badge>
              <Text tone="muted">Since {formatDate(data.twoFactorSince)}</Text>
            </Inline>
            <Link href={resolve("/security/two-factor/")}>Manage two-factor authentication</Link>
          {:else}
            <Badge tone="warning">Off</Badge>
            <Link href={resolve("/security/two-factor/")}>Set up two-factor authentication</Link>
          {/if}
        </Inline>
      </Section>
    </Stack>
    <Section
      layout="side-by-side"
      titleSize="md"
      title="Devices"
      description="Devices where you are signed in."
    >
      <Stack>
        <List variant="bordered" {items} aria-label="Devices" />
        {#if data.sessions.length > 1}
          <Form
            method="POST"
            action="?/signOutOthers"
            pending={othersForm.pending}
            {@attach othersForm.attach}
          >
            <Button type="submit" variant="secondary" loading={othersForm.pending}>
              Sign out all other devices
            </Button>
          </Form>
        {/if}
      </Stack>
    </Section>
  </Grid>
</Page>
