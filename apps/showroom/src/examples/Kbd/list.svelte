<script lang="ts">
  import { DescriptionList, Kbd } from "@cofob/design-system-svelte";
</script>

{#snippet search()}<Kbd keys={["Ctrl", "K"]} />{/snippet}
{#snippet save()}<Kbd keys={["Ctrl", "S"]} />{/snippet}

<DescriptionList
  items={[
    { term: "Search", description: search },
    { term: "Save", description: save },
  ]}
  layout="side-by-side"
/>
