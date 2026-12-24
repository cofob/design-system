<script lang="ts">
  import { Button, Stack, TextField } from "@cofob/design-system-svelte";
</script>

<form onsubmit={(event) => event.preventDefault()}>
  <Stack gap="md">
    <TextField label="Email" name="email" type="email" required />
    <Button type="submit" fullWidth>Subscribe</Button>
  </Stack>
</form>
