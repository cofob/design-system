<script lang="ts">
  import { Button, Disclosure, Stack, TextField } from "@cofob/design-system-svelte";
</script>

<form action="/deploy/">
  <Stack>
    <TextField label="Branch" name="branch" defaultValue="main" />
    <Disclosure heading="Advanced settings">
      <TextField label="Build command" name="command" defaultValue="npm run build" />
    </Disclosure>
    <Button type="submit">Deploy</Button>
  </Stack>
</form>
