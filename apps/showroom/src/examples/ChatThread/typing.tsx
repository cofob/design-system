import { ChatThread } from "@cofob/design-system-react";

const messages = [{ id: "1", author: "Jonas", text: "When do we meet?", own: true }];

export function ChatThreadTypingExample() {
  return <ChatThread label="Meeting" messages={messages} typing={["Mira", "Ada"]} />;
}
