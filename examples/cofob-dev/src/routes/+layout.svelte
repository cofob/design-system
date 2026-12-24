<script lang="ts">
  import "@cofob/design-system-css/index.css";
  import "../app.css";
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import {
    AppShell,
    BlueLine,
    Footer,
    Navbar,
    SkipLink,
    ThemeProvider,
    ThemeScript,
    ThemeToggle,
  } from "@cofob/design-system-svelte";
  import type { Snippet } from "svelte";

  let { children }: { children: Snippet } = $props();
</script>

<svelte:head>
  <ThemeScript />
  <link rel="alternate" type="application/rss+xml" title="cofob.dev blog" href={resolve("/rss.xml")} />
</svelte:head>

{#snippet brand()}<BlueLine>cofob</BlueLine>{/snippet}
{#snippet actions()}<ThemeToggle />{/snippet}

<ThemeProvider>
  <AppShell>
    <SkipLink />
    <Navbar
      brand="cofob"
      brandHref={resolve("/")}
      brandContent={brand}
      links={[{ label: "Blog", href: resolve("/blog/"), current: page.route.id?.startsWith("/blog") }]}
      {actions}
    />
    <main id="main-content" tabindex="-1">
      {@render children()}
    </main>
    <Footer
      class="cf-screen-only"
      brand={null}
      copyright={`© ${new Date().getFullYear()} cofob`}
      links={[
        { label: "RSS", href: resolve("/feed/") },
        { label: "Source code", href: "https://github.com/cofob/cofob.dev" },
        { label: "License", href: "https://cofob.dev/license/" },
      ]}
    />
  </AppShell>
</ThemeProvider>
