import { useState } from "react";
import { ChatThread, MessageComposer, Stack, type ChatMessage } from "@cofob/design-system-react";

export function ChatThreadComposerExample() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: "1", author: "Mira", text: "Hello. What is the order number?" },
  ]);
  const [typing, setTyping] = useState<string[]>([]);
  const add = (message: Omit<ChatMessage, "id">) =>
    setMessages((current) => [...current, { ...message, id: String(current.length + 1) }]);

  function send(text: string) {
    add({ author: "Jonas", text, own: true });
    setTyping(["Mira"]);
    setTimeout(() => {
      setTyping([]);
      add({ author: "Mira", text: "Thank you. I will check it." });
    }, 1500);
  }

  return (
    <Stack gap="sm">
      <ChatThread label="Support" messages={messages} typing={typing} scrollable />
      <MessageComposer label="Message to support" onSend={send} />
    </Stack>
  );
}
