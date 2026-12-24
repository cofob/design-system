<script lang="ts">
  import { Panel, Splitter } from "@cofob/design-system-svelte";
</script>

{#snippet drawing()}<Panel>Drawing</Panel>{/snippet}
{#snippet layers()}<Panel title="Layers">Background, Logo</Panel>{/snippet}
{#snippet colors()}<Panel title="Colors">Blue, Gray</Panel>{/snippet}
{#snippet tools()}
  <Splitter
    orientation="vertical"
    panes={[
      { id: "layers", label: "Layers", size: "50%", content: layers },
      { id: "colors", content: colors },
    ]}
  />
{/snippet}

<div style="block-size: 18rem">
  <Splitter
    panes={[
      { id: "drawing", content: drawing },
      { id: "tools", label: "Tools", size: 200, content: tools },
    ]}
  />
</div>
