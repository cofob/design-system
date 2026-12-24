import { useState } from "react";
import { Button, ChatThread, Stack, Text, type ChatMessage } from "@cofob/design-system-react";

const messages: ChatMessage[] = [
  { id: "1", author: "Mira", text: "The meeting is at ten." },
  { id: "2", author: "Jonas", text: "I will be there.", own: true },
];

export function ChatThreadActionsExample() {
  const [answered, setAnswered] = useState<ChatMessage>();

  return (
    <Stack gap="sm">
      <ChatThread
        label="Team"
        messages={messages}
        actions={(message) => (
          <Button
            size="sm"
            variant="ghost"
            aria-label={`Answer ${message.author}`}
            onClick={() => setAnswered(message)}
          >
            Answer
          </Button>
        )}
      />
      <Text role="status">{answered ? `Answer to: ${answered.text}` : null}</Text>
    </Stack>
  );
}
