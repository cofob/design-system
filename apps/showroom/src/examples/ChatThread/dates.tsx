import { ChatThread } from "@cofob/design-system-react";

const messages = [
  { id: "1", author: "Mira", text: "The build is green again.", dateTime: "2026-07-19T16:20:00Z" },
  { id: "2", author: "Mira", text: "I will release it now.", dateTime: "2026-07-20T07:05:00Z" },
  { id: "3", author: "Jonas", text: "Good.", dateTime: "2026-07-20T07:12:00Z", own: true },
];

export function ChatThreadDatesExample() {
  return (
    <ChatThread
      label="Release dates"
      messages={messages}
      locale="en-GB"
      timeZone="Europe/Berlin"
      dateLabels={{ "2026-07-20": "Today" }}
    />
  );
}
