<script lang="ts">
  import { CodeBlock, Tabs } from "@cofob/design-system-svelte";

  const tabs = [
    { id: "react", label: "React" },
    { id: "svelte", label: "Svelte" },
  ];
</script>

<Tabs label="Framework" {tabs}>
  {#snippet children(tab)}
    <CodeBlock code={`npm install @cofob/design-system-${tab.id}`} />
  {/snippet}
</Tabs>
