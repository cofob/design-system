<script lang="ts">
  import { Stack, Switch } from "@cofob/design-system-svelte";
</script>

<Stack gap="xs">
  <Switch name="backup" label="Daily backup" error="The backup did not start. Connect a disk." />
</Stack>
