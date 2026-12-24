<script lang="ts">
  import {
    AppShell,
    ChatThread,
    Container,
    Heading,
    MessageComposer,
    Section,
    Stack,
    type ChatMessage,
  } from "@cofob/design-system-svelte";

  let messages = $state<ChatMessage[]>([
    { id: "1", author: "Mira", text: "The build is green again.", timestamp: "09:41" },
    { id: "2", author: "Mira", text: "Can you review the release notes?", timestamp: "09:42" },
    {
      id: "3",
      author: "Jonas",
      text: "Yes. Then I will publish it.",
      timestamp: "09:44",
      own: true,
      status: "sent",
    },
  ]);

  function send(text: string) {
    const id = crypto.randomUUID();
    const timestamp = new Date().toLocaleTimeString("en-GB", { timeStyle: "short" });
    messages = [...messages, { id, author: "Jonas", text, timestamp, own: true, status: "sending" }];
    // Send the message to your server here. Set the status "failed" if the server does not answer.
    setTimeout(() => {
      messages = messages.map((item) => (item.id === id ? { ...item, status: "sent" } : item));
    }, 500);
  }
</script>

<AppShell
  ><main>
    <Container size="narrow">
      <Section>
        <Stack>
          <Heading level={1} size="2xl">Release</Heading>
          <ChatThread label="Release" {messages} scrollable />
          <MessageComposer onSend={send} />
        </Stack>
      </Section>
    </Container>
  </main></AppShell
>
