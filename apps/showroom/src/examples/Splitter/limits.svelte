<script lang="ts">
  import { Panel, Splitter } from "@cofob/design-system-svelte";
</script>

{#snippet folders()}<Panel>Folders</Panel>{/snippet}
{#snippet messages()}<Panel>Messages</Panel>{/snippet}
{#snippet message()}<Panel>Message</Panel>{/snippet}

<div style="block-size: 10rem">
  <Splitter
    panes={[
      { id: "folders", label: "Folders", size: 160, min: 100, max: 240, content: folders },
      { id: "messages", min: 120, content: messages },
      { id: "message", label: "Message", size: "40%", min: "20%", max: "60%", content: message },
    ]}
  />
</div>
