<script lang="ts">
  import "@cofob/design-system-css/index.css";
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import {
    AppShell,
    Footer,
    Navbar,
    SkipLink,
    ThemeProvider,
    ThemeScript,
    ThemeToggle,
    ToastProvider,
  } from "@cofob/design-system-svelte";
  import { onMount, type Snippet } from "svelte";
  import { SkyState, setSky } from "$lib/map/sky.svelte";
  import { Bookings, setBookings } from "$lib/nights/bookings.svelte";

  let { children }: { children: Snippet } = $props();

  // The pages share the time of the map and the bookings.
  const sky = setSky(new SkyState());
  const bookings = setBookings(new Bookings());
  onMount(() => {
    sky.start();
    bookings.load();
  });

  const links = $derived([
    { label: "Sky", href: resolve("/"), current: page.route.id === "/" },
    { label: "Visit", href: resolve("/visit/"), current: page.route.id === "/visit" },
    { label: "Past nights", href: resolve("/past-nights/"), current: page.route.id === "/past-nights" },
  ]);
</script>

<svelte:head>
  <ThemeScript />
</svelte:head>

{#snippet actions()}<ThemeToggle />{/snippet}

<ThemeProvider>
  <ToastProvider>
    <AppShell width="wide">
      <SkipLink />
      <Navbar brand="Stang Fell Observatory" brandHref={resolve("/")} {links} {actions} />
      <main id="main-content" tabindex="-1">
        {@render children()}
      </main>
      <Footer
        brand="Stang Fell Observatory"
        description="Stang Fell, North Pennines, England. 54.470° N, 2.050° W, 430 m above the sea."
        groups={[
          {
            title: "Observatory",
            links: [
              { label: "Nights", href: resolve("/#nights") },
              { label: "Visit", href: resolve("/visit/") },
              { label: "Past nights", href: resolve("/past-nights/") },
            ],
          },
          {
            title: "Contact",
            links: [
              { label: "nights@stangfell.example", href: "mailto:nights@stangfell.example" },
              { label: "01632 960 418", href: "tel:+441632960418" },
            ],
          },
        ]}
        copyright="This is an example of the cofob design system. The observatory does not exist."
      />
    </AppShell>
  </ToastProvider>
</ThemeProvider>
