<script lang="ts">
  import { Button, Checkbox, Stack } from "@cofob/design-system-svelte";

  let confirmed = $state(false);
</script>

<Stack align="start">
  <Checkbox name="confirmed" label="I saved the recovery codes" bind:checked={confirmed} />
  <Button disabled={!confirmed}>Continue</Button>
</Stack>
