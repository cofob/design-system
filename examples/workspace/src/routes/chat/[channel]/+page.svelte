<script lang="ts">
  import {
    type ChatMessage,
    type ListItem,
    Alert,
    Button,
    ChatThread,
    Heading,
    Highlight,
    Inline,
    List,
    Panel,
    SearchField,
    Splitter,
    Stack,
    Text,
  } from "@cofob/design-system-svelte";
  import { tick } from "svelte";
  import { page } from "$app/state";
  import ChannelPanel from "$lib/components/ChannelPanel.svelte";
  import Composer from "$lib/components/Composer.svelte";
  import MessageActions from "$lib/components/MessageActions.svelte";
  import MessageBody from "$lib/components/MessageBody.svelte";
  import { paths, toPlainText, url } from "$lib/references";
  import { medium } from "$lib/screen";
  import { deliver, typing, view } from "$lib/simulation.svelte";
  import { workspace, YOU } from "$lib/store.svelte";
  import { formatDateTime, timeZone } from "$lib/time";

  let { data } = $props();

  let query = $state("");

  const channel = $derived(data.channel);
  const target = $derived(page.url.searchParams.get("message"));

  const messages = $derived(
    workspace.inChannel(channel.id).map(({ id, author, at, status }): ChatMessage => ({
      id,
      author: workspace.person(author).name,
      dateTime: new Date(at).toISOString(),
      own: author === YOU,
      status,
      body: content,
    })),
  );

  const searching = $derived(query.trim() !== "");
  const results = $derived(
    searching
      ? workspace.messages
          .filter(({ text }) => toPlainText(text).toLowerCase().includes(query.trim().toLowerCase()))
          .toReversed()
      : [],
  );

  $effect(() => {
    view.channel = channel.id;
    return () => (view.channel = null);
  });

  // Also runs after each new message.
  $effect(() => {
    if (messages.length > 0 && workspace.unread(channel.id) > 0) workspace.markRead(channel.id);
  });

  $effect(() => {
    if (target && !query) void tick().then(() => show(target));
  });

  function show(id: string) {
    document.querySelector(`[data-message-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: "center" });
  }
</script>

<svelte:head><title>{channel.id} — Weather station</title></svelte:head>

{#snippet content({ id }: ChatMessage)}
  <MessageBody {id} />
{/snippet}

{#snippet messageActions({ id }: ChatMessage)}
  <MessageActions {id} />
{/snippet}

{#snippet found({ id }: ListItem)}
  <Highlight text={toPlainText(workspace.message(id)?.text ?? "")} {query} />
{/snippet}

{#snippet source({ id }: ListItem)}
  {@const message = workspace.message(id)}
  {#if message}
    {workspace.person(message.author).name} in {message.channel}, {formatDateTime(message.at)}
  {/if}
{/snippet}

{#snippet header()}
  <Inline justify="between" gap="sm" style="flex: 1">
    <div>
      <Heading level={1} size="md">{channel.id}</Heading>
      <Text size="sm" tone="muted">{channel.topic}</Text>
    </div>
    <SearchField
      aria-label="Search in messages"
      placeholder="Search in messages"
      size="sm"
      bind:value={query}
    />
  </Inline>
{/snippet}

{#snippet composer()}
  <Stack gap="sm">
    {#if !workspace.connected}
      <Alert tone="warning">
        No connection. New messages fail.
        <Button variant="secondary" size="sm" onclick={() => (workspace.connected = true)}>Connect</Button>
      </Alert>
    {/if}
    {#key channel.id}<Composer channel={channel.id} />{/key}
  </Stack>
{/snippet}

{#snippet conversation()}
  <Panel
    aria-label={channel.id}
    style="--cf-chat-content-width: 56rem"
    toolbar={header}
    footer={searching ? undefined : composer}
    padding={searching ? "md" : "none"}
    scrollable={searching}
  >
    {#if searching}
      <p role="status">{results.length === 1 ? "1 message" : `${results.length} messages`}</p>
      <!-- A click on a result closes the search. The links work without this handler. -->
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div onclick={(event) => (event.target as Element).closest("a") && (query = "")}>
        <List
          items={results.map(({ id, channel: from }) => ({
            id,
            title: found,
            description: source,
            href: url(paths.message(from, id)),
          }))}
        />
      </div>
    {:else}
      {#key channel.id}
        <ChatThread
          label={`Messages in ${channel.id}`}
          {messages}
          {timeZone}
          typing={typing[channel.id] ?? []}
          onRetry={({ id }) => void deliver(id)}
          actions={messageActions}
          fullHeight
        />
      {/key}
    {/if}
  </Panel>
{/snippet}

{#snippet about()}<ChannelPanel {channel} />{/snippet}

<Splitter
  panes={[
    {
      id: "chat",
      content: conversation,
      min: 400,
    },
    ...(medium.current
      ? [
          {
            id: "about",
            content: about,
            size: 352,
            min: 288,
            max: 560,
            label: "Width of the channel details",
          },
        ]
      : []),
  ]}
/>
