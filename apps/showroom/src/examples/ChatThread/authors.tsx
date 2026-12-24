import { ChatThread } from "@cofob/design-system-react";

export function ChatThreadAuthorsExample() {
  return (
    <ChatThread
      label="Ada"
      authors="none"
      messages={[
        { id: "1", author: "Ada", text: "Are you at home?" },
        { id: "2", author: "Jonas", text: "In ten minutes.", own: true },
      ]}
    />
  );
}
