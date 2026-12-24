<script lang="ts">
  import { MessageComposer, MessageQuote } from "@cofob/design-system-svelte";

  let quoted = $state(true);
</script>

{#snippet header()}
  <MessageQuote author="Ada" onRemove={() => (quoted = false)}>Can you bring the map?</MessageQuote>
{/snippet}

<MessageComposer
  label="Answer"
  header={quoted ? header : undefined}
  onSend={() => {
    quoted = false;
  }}
/>
