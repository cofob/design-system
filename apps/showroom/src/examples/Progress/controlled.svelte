<script lang="ts">
  import { Button, Progress, Stack } from "@cofob/design-system-svelte";

  let step = $state(1);
</script>

<Stack gap="sm" align="start">
  <Progress label="Setup" value={step} max={5} valueLabel={`Step ${step} of 5`} />
  <Button size="sm" onclick={() => (step = (step % 5) + 1)}>Next step</Button>
</Stack>
