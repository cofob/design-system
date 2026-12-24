<script lang="ts">
  import { Button, Panel, Splitter } from "@cofob/design-system-svelte";
  import type { SplitterValue } from "@cofob/design-system-svelte";

  let sizes = $state.raw<SplitterValue>({});
</script>

{#snippet chats()}<Panel>Chats</Panel>{/snippet}
{#snippet chat()}<Panel>Chat</Panel>{/snippet}
{#snippet profile()}<Panel>Profile</Panel>{/snippet}

<div style="block-size: 10rem">
  <Splitter
    panes={[
      { id: "chats", label: "Chats", size: 160, content: chats },
      { id: "chat", content: chat },
      { id: "profile", label: "Profile", size: 160, content: profile },
    ]}
    value={sizes}
    onValueChange={(value) => (sizes = value)}
  />
</div>
<Button variant="secondary" onclick={() => (sizes = {})}>Reset sizes</Button>
