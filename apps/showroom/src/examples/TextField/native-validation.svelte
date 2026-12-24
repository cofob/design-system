<script lang="ts">
  import { Button, Stack, TextField } from "@cofob/design-system-svelte";
</script>

<form onsubmit={(event) => event.preventDefault()}>
  <Stack>
    <TextField label="Work email" name="work-email" type="email" required />
    <Button type="submit">Subscribe</Button>
  </Stack>
</form>
