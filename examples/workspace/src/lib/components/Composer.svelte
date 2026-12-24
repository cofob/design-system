<script lang="ts">
  import {
    type MenuItem,
    type MessageSuggestion,
    Avatar,
    Button,
    DropdownMenu,
    IconButton,
    Inline,
    MessageComposer,
    Stack,
    StatusIndicator,
    Tag,
    toast,
  } from "@cofob/design-system-svelte";
  import { insertText } from "@cofob/design-system-css";
  import { AtSign, Mic, Paperclip, Plus } from "@lucide/svelte";
  import { onDestroy } from "svelte";
  import { Recorder } from "$lib/recorder.svelte";
  import { firstName } from "$lib/references";
  import { send, upload } from "$lib/simulation.svelte";
  import { workspace, YOU } from "$lib/store.svelte";
  import type { ChannelId } from "$lib/types";
  import { storeFile } from "$lib/uploads";
  import EmojiPicker from "./EmojiPicker.svelte";

  let { channel }: { channel: ChannelId } = $props();

  const recorder = new Recorder();

  let text = $state("");
  let files = $state<string[]>([]);
  let uploading = $state(0);
  let input = $state<HTMLTextAreaElement>();
  let fileInput = $state<HTMLInputElement>();

  const suggestions = [
    {
      sign: "@",
      label: "People",
      search: (query: string) =>
        workspace.people
          .filter(({ id, name }) => id !== YOU && name.toLowerCase().startsWith(query.toLowerCase()))
          .map((person) => ({
            id: person.id,
            label: person.name,
            leading: avatar,
            trailing: person.role,
            text: `@${firstName(person)}`,
          })),
    },
  ];

  onDestroy(() => recorder.cancel());

  function sendMessage(message: string) {
    send({ channel, text: message, files: files.length > 0 ? files : undefined });
    files = [];
  }

  function insert(value: string) {
    if (input) insertText(input, value);
  }

  async function attach(list: FileList | null) {
    for (const file of list ?? []) {
      uploading += 1;
      try {
        await upload(() => {});
        files = [...files, await storeFile(file)];
      } catch {
        toast({
          title: `${file.name} is not uploaded`,
          description: "There is no connection.",
          tone: "danger",
        });
      } finally {
        uploading -= 1;
      }
    }
    if (fileInput) fileInput.value = "";
    input?.focus();
  }

  async function startRecording() {
    try {
      await recorder.start();
    } catch {
      toast({
        title: "The microphone is not available",
        description: "Allow it in the browser.",
        tone: "danger",
      });
    }
  }

  async function sendRecording() {
    const voice = await recorder.stop();
    if (voice) send({ channel, text: "", voice });
  }

  function select({ id }: MenuItem) {
    if (id === "file") fileInput?.click();
    else if (id === "person") insert("@");
    else void startRecording();
  }
</script>

{#snippet paperclip()}<Paperclip />{/snippet}
{#snippet atSign()}<AtSign />{/snippet}
{#snippet mic()}<Mic />{/snippet}

{#snippet actions()}
  <DropdownMenu
    placement="top"
    items={[
      { id: "file", label: "Attach files", icon: paperclip },
      { id: "person", label: "Mention a person", icon: atSign },
      { id: "voice", label: "Record a voice message", icon: mic },
    ]}
    onSelect={select}
  >
    {#snippet trigger({ toggle, expanded, controls, id, onkeydown })}
      <IconButton
        label="Add"
        variant="ghost"
        {id}
        aria-haspopup="menu"
        aria-controls={controls}
        aria-expanded={expanded}
        onclick={toggle}
        {onkeydown}
      >
        <Plus aria-hidden="true" />
      </IconButton>
    {/snippet}
  </DropdownMenu>
  <EmojiPicker
    onEmoji={(value) => insert(value)}
    onSticker={(sticker) => send({ channel, text: "", sticker })}
  />
{/snippet}

{#snippet avatar({ label }: MessageSuggestion)}<Avatar name={label} size="sm" alt="" />{/snippet}

<Stack gap="sm">
  <input
    bind:this={fileInput}
    type="file"
    multiple
    hidden
    aria-label="Files"
    onchange={(event) => void attach(event.currentTarget.files)}
  />

  {#if files.length > 0 || uploading > 0}
    <Inline gap="sm">
      {#each files as id (id)}
        {@const name = workspace.file(id)?.name ?? ""}
        <Tag
          removable
          removeLabel={`Remove ${name}`}
          onRemove={() => {
            files = files.filter((file) => file !== id);
            workspace.deleteFile(id);
          }}>{name}</Tag
        >
      {/each}
      {#if uploading > 0}
        <StatusIndicator animated tone="info" role="status">Upload</StatusIndicator>
      {/if}
    </Inline>
  {/if}

  {#if recorder.seconds !== null}
    <Inline gap="sm">
      <StatusIndicator animated tone="danger">Recording, {recorder.seconds} s</StatusIndicator>
      <Button variant="secondary" size="sm" onclick={() => recorder.cancel()}>Cancel</Button>
      <Button size="sm" onclick={() => void sendRecording()}>Send</Button>
    </Inline>
  {:else}
    <MessageComposer
      label={`Message to ${channel}`}
      bind:value={text}
      bind:input
      allowEmpty={files.length > 0}
      onSend={sendMessage}
      disabled={uploading > 0}
      {actions}
      {suggestions}
    />
  {/if}
</Stack>
