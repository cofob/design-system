<script lang="ts">
  import { Checkbox, Stack } from "@cofob/design-system-svelte";

  let inbox = $state(true);
  let projects = $state(false);
</script>

<Stack gap="sm">
  <Checkbox
    label="All folders"
    checked={inbox && projects}
    indeterminate={inbox !== projects}
    onchange={(event) => {
      inbox = event.currentTarget.checked;
      projects = event.currentTarget.checked;
    }}
  />
  <Checkbox name="folder" value="Inbox" label="Inbox" bind:checked={inbox} />
  <Checkbox name="folder" value="Projects" label="Projects" bind:checked={projects} />
</Stack>
