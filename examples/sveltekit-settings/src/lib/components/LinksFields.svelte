<script lang="ts">
  import { enhanced } from "$lib/enhanced.svelte";
  import { FieldList, TextField } from "@cofob/design-system-svelte";

  interface Link {
    label: string;
    url: string;
  }

  let { links, max }: { links: readonly Link[]; max: number } = $props();
</script>

<!-- Without JavaScript there is one empty row for a new link, and an emptied row removes a link. -->
<FieldList
  label="Links"
  description={enhanced.current ? `Up to ${max}.` : `Up to ${max}. Empty a row to remove the link.`}
  defaultValue={links.map((link, index) => ({ ...link, id: String(index) }))}
  createItem={() => ({ label: "", url: "", id: crypto.randomUUID() })}
  itemLabel={({ label }, index) => label || `Link ${index + 1}`}
  addLabel="Add a link"
  columns="2fr 3fr"
  {max}
  spareRow
>
  {#snippet children(link, { index, update })}
    <TextField
      label="Name"
      name={`links.${index}.label`}
      value={link.label}
      oninput={({ currentTarget }) => update({ label: currentTarget.value })}
    />
    <TextField
      label="Address"
      type="url"
      name={`links.${index}.url`}
      value={link.url}
      oninput={({ currentTarget }) => update({ url: currentTarget.value })}
    />
  {/snippet}
</FieldList>
