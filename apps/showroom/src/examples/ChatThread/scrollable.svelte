<script lang="ts">
  import { Button, ChatThread, Inline, Stack } from "@cofob/design-system-svelte";

  const texts = [
    "The tests run.",
    "Two tests fail.",
    "I look at the log.",
    "The port is in use.",
    "I changed the port.",
    "All tests pass.",
  ];
  const createMessage = (number: number, text: string) => ({ id: String(number), author: "Mira", text });

  let messages = $state(texts.map((text, index) => createMessage(index, text)));
  const first = $derived(Number(messages[0]?.id));
</script>

<Stack gap="sm">
  <ChatThread label="Test run" {messages} scrollable style="--cf-chat-max-height: 16rem" />
  <Inline gap="sm">
    <Button
      variant="secondary"
      onclick={() =>
        messages.unshift(...[3, 2, 1].map((offset) => createMessage(first - offset, "An older message.")))}
      >Load older messages</Button
    >
    <Button
      variant="secondary"
      onclick={() => messages.push(createMessage(first + messages.length, "The next run starts."))}
      >Receive a message</Button
    >
  </Inline>
</Stack>
