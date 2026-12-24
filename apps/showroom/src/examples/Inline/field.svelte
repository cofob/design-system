<script lang="ts">
  import { Button, Inline, TextField } from "@cofob/design-system-svelte";
</script>

<Inline gap="sm" align="end" wrap={false}>
  <TextField label="New step" />
  <Button variant="secondary">Add</Button>
</Inline>
