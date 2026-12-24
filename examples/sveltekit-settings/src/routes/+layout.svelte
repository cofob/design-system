<script lang="ts">
  import "@cofob/design-system-css/index.css";
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import { enhanced } from "$lib/enhanced.svelte";
  import { createForm } from "$lib/forms.svelte";
  import { formatDate } from "@cofob/design-system-css";
  import {
    Alert,
    AppShell,
    Button,
    Container,
    Form,
    Navbar,
    Section,
    SkipLink,
    Stack,
    TabNav,
    ThemeProvider,
    ThemeScript,
    ThemeToggle,
    toast,
    ToastProvider,
  } from "@cofob/design-system-svelte";
  import { onMount, untrack } from "svelte";

  let { data, children } = $props();

  const sections = [
    { id: "", label: "Overview", href: resolve("/") },
    { id: "profile", label: "Profile", href: resolve("/profile/") },
    { id: "security", label: "Security", href: resolve("/security/") },
    { id: "notifications", label: "Notifications", href: resolve("/notifications/") },
    { id: "api-keys", label: "API keys", href: resolve("/api-keys/") },
    { id: "billing", label: "Billing", href: resolve("/billing/") },
    { id: "data", label: "Data", href: resolve("/data/") },
  ];
  // An unknown address has no route, and then no link is the current one.
  const section = $derived(page.route.id?.split("/")[1]);
  const links = $derived(sections.map(({ id, label, href }) => ({ label, href, current: id === section })));

  const keepAccount = createForm();

  // A message in the first HTML stays an Alert. Later messages arrive without a page load and become toasts.
  const firstFlash = untrack(() => data.flash);
  let shownFlash = firstFlash?.id;
  $effect(() => {
    if (!data.flash || data.flash.id === shownFlash) return;
    shownFlash = data.flash.id;
    toast(data.flash.text, { tone: "success" });
  });

  onMount(() => {
    enhanced.current = true;
  });
</script>

<svelte:head>
  <ThemeScript />
</svelte:head>

{#snippet actions()}<ThemeToggle showLabel={false} />{/snippet}

<ThemeProvider>
  <ToastProvider>
    <AppShell width="wide">
      <SkipLink />
      <Navbar
        class="cf-screen-only"
        sticky
        brand="Harbor Maps"
        brandHref={resolve("/")}
        collapseAt="never"
        {actions}
      />
      <Container>
        <TabNav label="Account" {links} />
      </Container>
      <main id="main-content" tabindex="-1">
        <Container>
          <Section>
            <Stack gap="xl">
              {#if data.deletionAt}
                <Alert tone="danger" title={`This account will be deleted on ${formatDate(data.deletionAt)}`}>
                  <Form
                    method="POST"
                    action={`${resolve("/data/")}?/keepAccount`}
                    pending={keepAccount.pending}
                    {@attach keepAccount.attach}
                  >
                    <p>You can use all functions until then.</p>
                    <Button type="submit" size="sm" variant="secondary" loading={keepAccount.pending}>
                      Keep the account
                    </Button>
                  </Form>
                </Alert>
              {/if}
              {#if data.flash && data.flash === firstFlash}
                <Alert tone="success">{data.flash.text}</Alert>
              {/if}
              {@render children()}
            </Stack>
          </Section>
        </Container>
      </main>
    </AppShell>
  </ToastProvider>
</ThemeProvider>
