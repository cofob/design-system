<script lang="ts">
  import { MessageComposer } from "@cofob/design-system-svelte";

  let error = $state("");
  let attempts = 0;
</script>

<MessageComposer
  label="Reply"
  defaultValue="I will be late."
  {error}
  onSend={async () => {
    error = "";
    await new Promise((resolve) => setTimeout(resolve, 1000));
    attempts += 1;
    if (attempts > 1) return true;
    error = "The message was not sent. Send it again.";
    return false;
  }}
/>
