import { useState } from "react";
import { ChatThread, type ChatMessage } from "@cofob/design-system-react";

const labels = {
  sending: "Wird gesendet",
  sent: "Gesendet",
  failed: "Nicht gesendet",
  retry: "Erneut senden",
  newMessages: "Neue Nachrichten",
  typing: (names: readonly string[]) => `${names.join(", ")} schreibt`,
};
const messages: ChatMessage[] = [
  {
    id: "1",
    author: "Jonas",
    text: "Ich komme später.",
    dateTime: "2026-07-20T07:12:00Z",
    own: true,
    status: "failed",
  },
];

export function ChatThreadLabelsExample() {
  const [sent, setSent] = useState(false);

  return (
    <ChatThread
      lang="de"
      label="Reise"
      locale="de"
      timeZone="Europe/Berlin"
      labels={labels}
      messages={sent ? messages.map((message) => ({ ...message, status: "sent" as const })) : messages}
      typing={["Mira"]}
      onRetry={() => setSent(true)}
    />
  );
}
