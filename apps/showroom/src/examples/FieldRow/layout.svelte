<script lang="ts">
  import { Checkbox, FieldLayout, FieldRow, TextField } from "@cofob/design-system-svelte";
</script>

<FieldLayout>
  <TextField label="Folder" value="Photos" />
  <FieldRow label="Position">
    <TextField aria-label="Position X" value="0" />
    <TextField aria-label="Position Y" value="1.5" />
    <TextField aria-label="Position Z" value="4" />
  </FieldRow>
  <FieldRow label="Access">
    <Checkbox label="Read" checked />
    <Checkbox label="Write" />
  </FieldRow>
</FieldLayout>
