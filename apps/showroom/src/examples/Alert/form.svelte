<script lang="ts">
  import { Alert, Button, Link, Stack, TextField } from "@cofob/design-system-svelte";

  let domain = $state("");
  let invalid = $state(false);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    invalid = !domain;
  }
</script>

<form onsubmit={submit}>
  <Stack gap="md">
    {#if invalid}
      <Alert tone="danger" title="The domain was not added">
        <Link href="#domain">Enter a domain</Link>
      </Alert>
    {/if}
    <TextField id="domain" name="domain" label="Domain" bind:value={domain} />
    <Button type="submit">Add domain</Button>
  </Stack>
</form>
