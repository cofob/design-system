<script lang="ts">
  import "@cofob/design-system-css/index.css";
  import {
    AppShell,
    Navbar,
    SkipLink,
    ThemeProvider,
    ThemeScript,
    ThemeToggle,
    ToastProvider,
  } from "@cofob/design-system-svelte";
  import type { Snippet } from "svelte";

  let { children }: { children: Snippet } = $props();
</script>

<svelte:head>
  <ThemeScript />
</svelte:head>

{#snippet actions()}<ThemeToggle />{/snippet}

<ThemeProvider>
  <!-- ToastProvider also renders the ToastViewport. -->
  <ToastProvider>
    <AppShell>
      <SkipLink />
      <Navbar brand="Notes" links={[{ label: "All notes", href: "/", current: true }]} {actions} />
      <main id="main-content" tabindex="-1">
        {@render children()}
      </main>
    </AppShell>
  </ToastProvider>
</ThemeProvider>
