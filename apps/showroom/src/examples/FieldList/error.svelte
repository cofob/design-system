<script lang="ts">
  import { FieldList, TextField } from "@cofob/design-system-svelte";
</script>

<FieldList
  label="Redirects"
  error="Correct one redirect."
  defaultValue={[
    { id: 1, from: "/old", to: "/new" },
    { id: 2, from: "news", to: "/blog" },
  ]}
  createItem={() => ({ id: Date.now(), from: "", to: "" })}
>
  {#snippet children(redirect)}
    <TextField
      label="From"
      defaultValue={redirect.from}
      error={redirect.from === "news" ? "Start with a slash." : undefined}
    />
    <TextField label="To" defaultValue={redirect.to} />
  {/snippet}
</FieldList>
