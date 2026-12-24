import { ChatThread } from "@cofob/design-system-react";

const messages = Array.from({ length: 12 }, (_, index) => ({
  id: String(index + 1),
  author: index % 3 === 0 ? "Noor" : "Ada",
  text: `Message ${index + 1}`,
}));

export function ChatThreadUnreadExample() {
  return (
    <ChatThread
      label="Garden"
      messages={messages}
      unreadFrom="6"
      scrollable
      onJumpToEnd={() => undefined}
      style={{ maxBlockSize: "16rem" }}
    />
  );
}
