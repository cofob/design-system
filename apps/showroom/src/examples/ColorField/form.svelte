<script lang="ts">
  import { Button, ColorField, Stack } from "@cofob/design-system-svelte";
</script>

<form onsubmit={(event) => event.preventDefault()}>
  <Stack>
    <ColorField label="Brand color" name="brand-color" required />
    <Button type="submit">Save</Button>
  </Stack>
</form>
