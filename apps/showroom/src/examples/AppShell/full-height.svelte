<script lang="ts">
  import { AppShell, Panel, Splitter, StatusBar } from "@cofob/design-system-svelte";
</script>

{#snippet files()}<Panel title="Files">notes.md</Panel>{/snippet}
{#snippet text()}<Panel title="notes.md">Buy a new belt for the printer.</Panel>{/snippet}

<AppShell fullHeight>
  <main>
    <Splitter
      panes={[
        { id: "files", label: "Files", size: 200, content: files },
        { id: "text", content: text },
      ]}
    />
  </main>
  <StatusBar><span>1 file</span></StatusBar>
</AppShell>
