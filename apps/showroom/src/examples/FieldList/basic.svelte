<script lang="ts">
  import { FieldList, TextField } from "@cofob/design-system-svelte";
</script>

<FieldList
  label="Links"
  addLabel="Add link"
  defaultValue={[
    { id: 1, name: "Blog", url: "https://example.com" },
    { id: 2, name: "Code", url: "https://example.org" },
  ]}
  createItem={() => ({ id: Date.now(), name: "", url: "" })}
  itemLabel={(_item, index) => `Link ${index + 1}`}
>
  {#snippet children(link, { update })}
    <TextField
      label="Name"
      value={link.name}
      oninput={(event) => update({ name: event.currentTarget.value })}
    />
    <TextField
      label="Address"
      type="url"
      value={link.url}
      oninput={(event) => update({ url: event.currentTarget.value })}
    />
  {/snippet}
</FieldList>
