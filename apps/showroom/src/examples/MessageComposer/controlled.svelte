<script lang="ts">
  import { Button, Inline, MessageComposer, Stack, Text } from "@cofob/design-system-svelte";

  let draft = $state("Thank you!");
</script>

<Stack gap="sm">
  <MessageComposer
    label="Answer"
    value={draft}
    onValueChange={(value) => (draft = value)}
    onSend={() => {}}
    inputProps={{ maxlength: 200 }}
  />
  <Inline gap="sm">
    <Button variant="secondary" size="sm" onclick={() => (draft = "I will check it.")}>Use a template</Button>
    <Text>{draft.length} of 200</Text>
  </Inline>
</Stack>
