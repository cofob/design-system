import { ChatThread, Kbd } from "@cofob/design-system-react";

const messages = [
  {
    id: "1",
    author: "Jonas",
    body: (
      <>
        Press <Kbd>/</Kbd> to search.
      </>
    ),
  },
];

export function ChatThreadContentExample() {
  return <ChatThread label="Tips" messages={messages} />;
}
