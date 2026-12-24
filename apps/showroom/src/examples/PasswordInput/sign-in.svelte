<script lang="ts">
  import { Button, PasswordInput, Stack, TextField } from "@cofob/design-system-svelte";
</script>

<form onsubmit={(event) => event.preventDefault()}>
  <Stack>
    <TextField label="Email" name="email" type="email" autocomplete="username" required />
    <PasswordInput label="Password" name="account-password" required />
    <Button type="submit">Sign in</Button>
  </Stack>
</form>
