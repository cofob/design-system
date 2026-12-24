<script lang="ts">
  import { Button, Checkbox, Inline } from "@cofob/design-system-svelte";
</script>

<Inline gap="sm" wrap={false}>
  <Checkbox label="Send a weekly summary of the changes to all project members" />
  <Button size="sm" variant="secondary">Edit</Button>
</Inline>
