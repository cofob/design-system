<script lang="ts">
  import { MessageComposer, Stack, Text } from "@cofob/design-system-svelte";

  let sent = $state("nothing");
</script>

<Stack gap="sm">
  <MessageComposer
    onSend={(message) => {
      sent = message;
    }}
  />
  <Text>Sent: {sent}</Text>
</Stack>
