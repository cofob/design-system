<script lang="ts">
  import { Panel, Splitter, Text } from "@cofob/design-system-svelte";
  import type { SplitterValue } from "@cofob/design-system-svelte";

  const stored: SplitterValue = { outline: 140 };
  let saved = $state.raw(stored);
</script>

{#snippet outline()}<Panel>Outline</Panel>{/snippet}
{#snippet page()}<Panel>Page</Panel>{/snippet}

<div style="block-size: 10rem">
  <Splitter
    panes={[
      { id: "outline", label: "Outline", size: 200, content: outline },
      { id: "page", content: page },
    ]}
    defaultValue={stored}
    onValueCommit={(value) => (saved = value)}
  />
</div>
<Text>Saved: {JSON.stringify(saved)}</Text>
