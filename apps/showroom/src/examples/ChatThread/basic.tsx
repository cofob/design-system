import { ChatThread } from "@cofob/design-system-react";

const messages = [
  { id: "1", author: "Mira", body: "The build is green again.", timestamp: "09:41" },
  { id: "2", author: "Mira", body: "Can you review the notes?", timestamp: "09:42" },
  { id: "3", author: "Jonas", body: "Yes, I will do it before lunch.", timestamp: "09:44", own: true },
];

export function ChatThreadExample() {
  return <ChatThread label="Release discussion" messages={messages} />;
}
