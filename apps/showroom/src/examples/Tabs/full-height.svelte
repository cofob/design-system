<script lang="ts">
  import { List, Panel, SearchField, Tabs } from "@cofob/design-system-svelte";

  const names = ["Ada", "Grace", "Linus", "Margaret", "Tim"];
</script>

{#snippet contacts()}
  <Panel aria-label="Contacts">
    {#snippet toolbar()}
      <SearchField aria-label="Search contacts" placeholder="Search contacts" size="sm" />
    {/snippet}
    <List variant="plain" items={names.map((name) => ({ id: name, title: name }))} />
  </Panel>
{/snippet}

<div style="block-size: 14rem">
  <Tabs
    fullHeight
    label="Address book"
    tabs={[
      { id: "contacts", label: "Contacts", content: contacts },
      { id: "groups", label: "Groups", content: "No groups." },
    ]}
  />
</div>
