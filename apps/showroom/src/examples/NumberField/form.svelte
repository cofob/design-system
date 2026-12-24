<script lang="ts">
  import { Button, NumberField, Stack } from "@cofob/design-system-svelte";
</script>

<form onsubmit={(event) => event.preventDefault()}>
  <Stack>
    <NumberField label="Amount, €" name="amount" min={5} step={5} required />
    <Button type="submit">Donate</Button>
  </Stack>
</form>
