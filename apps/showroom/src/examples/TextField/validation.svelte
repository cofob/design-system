<script lang="ts">
  import { Button, Stack, TextField } from "@cofob/design-system-svelte";

  let code = $state("");
  let error = $state("");
</script>

<form
  novalidate
  onsubmit={(event) => {
    event.preventDefault();
    error = code ? "" : "Enter the code from the email.";
  }}
>
  <Stack>
    <TextField label="Code" name="code" autocomplete="one-time-code" bind:value={code} {error} />
    <Button type="submit">Confirm</Button>
  </Stack>
</form>
