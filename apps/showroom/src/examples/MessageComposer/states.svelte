<script lang="ts">
  import { MessageComposer, Stack } from "@cofob/design-system-svelte";
</script>

<Stack gap="sm">
  <MessageComposer label="Message to Mira" defaultValue="I will be late." pending />
  <MessageComposer label="Message to a closed chat" placeholder="This chat is closed" disabled />
</Stack>
