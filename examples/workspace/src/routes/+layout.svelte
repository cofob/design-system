<script lang="ts">
  import "@cofob/design-system-css/index.css";
  import "@cofob/design-system-asciinema-player/styles.css";
  import "@cofob/design-system-editor/styles.css";
  import "@cofob/design-system-markdown/styles.css";
  import "../app.css";
  import { page } from "$app/state";
  import {
    type ListItem,
    type SidebarGroup,
    Alert,
    AppShell,
    Avatar,
    List,
    Navbar,
    Sidebar,
    SkipLink,
    Stack,
    ThemeProvider,
    ThemeToggle,
    ToastProvider,
  } from "@cofob/design-system-svelte";
  import { CalendarDays, CloudSun, Files, Hash, ListChecks, NotebookText } from "@lucide/svelte";
  import type { Snippet } from "svelte";
  import Notifications from "$lib/components/Notifications.svelte";
  import Presence from "$lib/components/Presence.svelte";
  import SearchPalette from "$lib/components/SearchPalette.svelte";
  import UserMenu from "$lib/components/UserMenu.svelte";
  import Welcome from "$lib/components/Welcome.svelte";
  import { browser } from "$app/environment";
  import { paths, url } from "$lib/references";
  import { phone } from "$lib/screen";
  import { channels, workspace, YOU } from "$lib/store.svelte";

  let { children }: { children: Snippet } = $props();

  const framed = browser && window.self !== window.top;

  const isCurrent = (path: string) => page.url.pathname === url(path);
  const openTasks = $derived(
    workspace.tasks.filter((task) => task.status !== "done" && task.people.includes(YOU)).length,
  );

  const groups = $derived<SidebarGroup[]>([
    {
      id: "main",
      links: [
        { href: url("/"), label: "Today", icon: today, current: isCurrent("/") },
        {
          href: url("/tasks/"),
          label: "Tasks",
          icon: tasks,
          current: isCurrent("/tasks/"),
          badge: openTasks || undefined,
        },
        { href: url("/notes/"), label: "Notes", icon: notes, current: isCurrent("/notes/") },
        { href: url("/files/"), label: "Files", icon: files, current: isCurrent("/files/") },
      ],
    },
    {
      id: "channels",
      label: "Channels",
      links: channels.map(({ id }) => ({
        href: url(paths.channel(id)),
        label: id,
        icon: channel,
        current: isCurrent(paths.channel(id)),
        badge: workspace.unread(id) || undefined,
      })),
    },
  ]);
</script>

{#snippet today()}<CalendarDays />{/snippet}
{#snippet tasks()}<ListChecks />{/snippet}
{#snippet notes()}<NotebookText />{/snippet}
{#snippet files()}<Files />{/snippet}
{#snippet channel()}<Hash />{/snippet}

{#snippet avatar({ title }: ListItem)}<Avatar name={title as string} size="sm" alt="" />{/snippet}
{#snippet presence({ id }: ListItem)}<Presence presence={workspace.person(id).presence} />{/snippet}

{#snippet actions()}
  <SearchPalette />
  <Notifications />
  {#if !phone.current}<ThemeToggle showLabel={false} />{/if}
  <UserMenu />
{/snippet}

{#snippet logo()}<CloudSun aria-hidden="true" />{/snippet}

{#snippet team()}
  <Stack gap="sm">
    {#if phone.current}<div><ThemeToggle /></div>{/if}
    <List
      aria-label="Team"
      variant="plain"
      density="compact"
      items={workspace.people
        .filter(({ id }) => id !== YOU)
        .map(({ id, name }) => ({ id, title: name, leading: avatar, trailing: presence }))}
    />
  </Stack>
{/snippet}

<ThemeProvider>
  <ToastProvider>
    <AppShell width="full" fullHeight>
      <SkipLink />
      <Navbar
        brand="Weather station"
        brandContent={phone.current ? logo : undefined}
        brandHref={url("/")}
        collapseAt="never"
        {actions}
      />
      <Sidebar {groups} label="Workspace" footer={team} />
      <main id="main-content" tabindex="-1">
        {#if !workspace.saved}
          <Alert tone="warning" title="The changes are not saved">
            The browser has no space for more data. Delete a file, or reset the data.
          </Alert>
        {/if}
        {@render children()}
      </main>
    </AppShell>
    <!-- In a frame, the dialog would take the focus from the page around it. -->
    {#if !workspace.welcomed && !framed}<Welcome />{/if}
  </ToastProvider>
</ThemeProvider>
