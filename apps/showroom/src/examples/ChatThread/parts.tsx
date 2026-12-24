import {
  ChatThread,
  LinkPreview,
  MessageQuote,
  Reactions,
  type ChatMessage,
} from "@cofob/design-system-react";

const messages: ChatMessage[] = [
  {
    id: "route",
    author: "Ada",
    body: (
      <>
        <p>Here is the route.</p>
        <LinkPreview
          href="#walks"
          title="Ten short walks"
          description="Routes that start at a station."
          site="walks.example"
        />
        <Reactions items={[{ id: "thumbs-up", label: "Thumbs up", icon: "👍", count: 3 }]} />
      </>
    ),
    dateTime: "2026-07-19T09:41:00Z",
  },
  {
    id: "answer",
    author: "Jonas",
    body: (
      <>
        <MessageQuote author="Ada">Here is the route.</MessageQuote>
        <p>Thank you!</p>
      </>
    ),
    own: true,
    dateTime: "2026-07-19T09:42:00Z",
  },
];

export function ChatThreadPartsExample() {
  return <ChatThread label="Route" messages={messages} />;
}
