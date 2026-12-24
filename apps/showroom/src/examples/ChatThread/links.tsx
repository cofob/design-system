import { ChatThread } from "@cofob/design-system-react";

const messages = [
  { id: "1", author: "Mira", body: "The report is ready.", link: "/reports/july/", linkLabel: "July report" },
  { id: "2", author: "Jonas", link: "https://example.com/", linkExternal: true, own: true },
];

export function ChatThreadLinksExample() {
  return <ChatThread label="Reports" messages={messages} />;
}
