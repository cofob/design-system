import { useState } from "react";
import { ChatThread, type ChatMessage } from "@cofob/design-system-react";

const initialMessages: ChatMessage[] = [
  { id: "1", author: "Jonas", text: "I am on the train.", timestamp: "09:41", own: true, status: "sent" },
  { id: "2", author: "Jonas", text: "I will be late.", timestamp: "09:44", own: true, status: "failed" },
];

export function ChatThreadStatusExample() {
  const [messages, setMessages] = useState(initialMessages);
  const setStatus = (id: string, status: ChatMessage["status"]) =>
    setMessages((current) => current.map((item) => (item.id === id ? { ...item, status } : item)));

  function retry({ id }: ChatMessage) {
    setStatus(id, "sending");
    setTimeout(() => setStatus(id, "sent"), 1000);
  }

  return <ChatThread label="Travel" messages={messages} onRetry={retry} />;
}
