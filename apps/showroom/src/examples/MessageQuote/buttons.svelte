<script lang="ts">
  import { MessageQuote, Stack, Text } from "@cofob/design-system-svelte";

  let status = $state("");
</script>

{#snippet leading()}<img
    src="https://sticks.cfb.wtf/telegram-emoji/2764.first-frame.a9731b1d2017.webp"
    alt=""
  />{/snippet}

<Stack gap="sm">
  <MessageQuote
    author="Ada"
    {leading}
    onSelect={() => (status = "Opened")}
    onRemove={() => (status = "Removed")}
    removeLabel="Cancel the answer">Photo</MessageQuote
  >
  <Text role="status">{status}</Text>
</Stack>
