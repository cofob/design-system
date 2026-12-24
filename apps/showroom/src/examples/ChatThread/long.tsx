import { useState } from "react";
import { ChatThread, type ChatMessage } from "@cofob/design-system-react";

const all: ChatMessage[] = Array.from({ length: 2000 }, (_, index) => ({
  id: String(index + 1),
  author: index % 5 === 0 ? "Jonas" : "Ada",
  own: index % 5 === 0,
  text: `Message ${index + 1}`,
}));

export function ChatThreadLongExample() {
  const [start, setStart] = useState(all.length - 80);
  return (
    <ChatThread
      label="Project"
      messages={all.slice(start, start + 80)}
      scrollable
      focusableMessages
      onLoadOlder={start > 0 ? () => setStart(Math.max(0, start - 40)) : undefined}
      onLoadNewer={start < all.length - 80 ? () => setStart(start + 40) : undefined}
      onJumpToEnd={() => setStart(all.length - 80)}
      style={{ maxBlockSize: "20rem" }}
    />
  );
}
