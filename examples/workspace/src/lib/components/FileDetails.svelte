<script lang="ts">
  import {
    Alert,
    Button,
    CodeBlock,
    DescriptionList,
    FormatBytes,
    Heading,
    Inline,
    List,
    Select,
    Stack,
    TextField,
    toast,
  } from "@cofob/design-system-svelte";
  import { Download, Trash2 } from "@lucide/svelte";
  import { goto } from "$app/navigation";
  import { paths, url } from "$lib/references";
  import { send } from "$lib/simulation.svelte";
  import { channels, workspace } from "$lib/store.svelte";
  import { formatDateTime } from "$lib/time";
  import type { ChannelId, StoredFile } from "$lib/types";
  import { download } from "$lib/uploads";
  import Attachment from "./Attachment.svelte";
  import SidePanel from "./SidePanel.svelte";

  let { file }: { file: StoredFile } = $props();

  let channel = $state<string>("general");

  const messages = $derived(workspace.messages.filter(({ files }) => files?.includes(file.id)));
  const close = () => goto(url("/files/"), { keepFocus: true, noScroll: true });

  async function remove() {
    const restore = workspace.deleteFile(file.id);
    await close();
    toast({ title: "File deleted", action: { label: "Undo", onClick: restore } });
  }

  function share() {
    send({ channel: channel as ChannelId, text: "", files: [file.id] });
    toast({
      title: `Sent to ${channel}`,
      action: { label: "Open", onClick: () => void goto(url(paths.channel(channel as ChannelId))) },
    });
  }
</script>

{#snippet size()}<FormatBytes value={file.size} />{/snippet}

{#snippet footer()}
  <Button variant="ghost" onclick={() => void remove()}>
    {#snippet leading()}<Trash2 aria-hidden="true" />{/snippet}
    Delete
  </Button>
  <Button onclick={() => download(file)}>
    {#snippet leading()}<Download aria-hidden="true" />{/snippet}
    Download
  </Button>
{/snippet}

<SidePanel title={file.name} onClose={close} {footer}>
  <Stack gap="lg">
    {#if file.temporary}
      <Alert tone="warning">The file is large. It stays only until you close the page.</Alert>
    {/if}
    {#if file.text === undefined}
      <Attachment id={file.id} />
    {:else}
      <CodeBlock code={file.text} language={file.name.split(".").at(-1)} lineNumbers />
    {/if}
    <TextField label="Name" bind:value={() => file.name, (name) => name.trim() && (file.name = name)} />
    <DescriptionList
      layout="side-by-side"
      items={[
        { id: "size", term: "Size", description: size },
        { id: "author", term: "Added by", description: workspace.person(file.author).name },
        { id: "date", term: "Date", description: formatDateTime(file.at) },
      ]}
    />
    <Inline gap="sm" align="end">
      <Select
        label="Send to a channel"
        options={channels.map(({ id }) => ({ value: id, label: id }))}
        bind:value={channel}
      />
      <Button variant="secondary" onclick={share}>Send</Button>
    </Inline>
    {#if messages.length > 0}
      <section>
        <Heading level={3} size="sm">Messages with this file</Heading>
        <List
          items={messages.map(({ id, author, channel: from, at }) => ({
            id,
            title: `${workspace.person(author).name} in ${from}`,
            description: formatDateTime(at),
            href: url(paths.message(from, id)),
          }))}
        />
      </section>
    {/if}
  </Stack>
</SidePanel>
