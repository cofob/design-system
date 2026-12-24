<script lang="ts">
  import {
    EmptyState,
    IconButton,
    List,
    Popover,
    RelativeTime,
    type ListItem,
  } from "@cofob/design-system-svelte";
  import { Bell } from "@lucide/svelte";
  import { url } from "$lib/references";
  import { workspace } from "$lib/store.svelte";

  let open = $state(false);

  const unread = $derived(workspace.notifications.filter((notification) => !notification.read).length);
  const items = $derived(
    workspace.notifications.slice(0, 8).map(({ id, text, path }) => ({
      id,
      title: text,
      href: url(path),
      description: time,
    })),
  );

  // The badge stays while the list is open.
  function changeOpen(next: boolean) {
    if (!next) workspace.markNotificationsRead();
  }
</script>

{#snippet time({ id }: ListItem)}
  {@const notification = workspace.notifications.find((item) => item.id === id)}
  {#if notification}<RelativeTime value={notification.at} now={Date.now()} />{/if}
{/snippet}

<Popover bind:open onOpenChange={changeOpen} aria-label="Notifications">
  {#snippet trigger({ toggle, expanded, controls })}
    <IconButton
      label="Notifications"
      variant="ghost"
      size="sm"
      badge={unread}
      badgeLabel={`${unread} new`}
      aria-controls={controls}
      aria-expanded={expanded}
      onclick={toggle}
    >
      <Bell aria-hidden="true" />
    </IconButton>
  {/snippet}
  {#if items.length > 0}
    <!-- A click on a link closes the list. The links work without this handler. -->
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div onclick={(event) => (event.target as Element).closest("a") && (open = false)}>
      <List {items} />
    </div>
  {:else}
    <EmptyState title="No notifications" />
  {/if}
</Popover>
