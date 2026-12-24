import { useState, type CSSProperties } from "react";
import { Button, ChatThread, Inline, Stack } from "@cofob/design-system-react";

const texts = [
  "The tests run.",
  "Two tests fail.",
  "I look at the log.",
  "The port is in use.",
  "I changed the port.",
  "All tests pass.",
];
const createMessage = (number: number, text: string) => ({ id: String(number), author: "Mira", text });

export function ChatThreadScrollableExample() {
  const [messages, setMessages] = useState(() => texts.map((text, index) => createMessage(index, text)));
  const first = Number(messages[0]?.id);

  return (
    <Stack gap="sm">
      <ChatThread
        label="Test run"
        messages={messages}
        scrollable
        style={{ "--cf-chat-max-height": "16rem" } as CSSProperties}
      />
      <Inline gap="sm">
        <Button
          variant="secondary"
          onClick={() =>
            setMessages([
              ...[3, 2, 1].map((offset) => createMessage(first - offset, "An older message.")),
              ...messages,
            ])
          }
        >
          Load older messages
        </Button>
        <Button
          variant="secondary"
          onClick={() =>
            setMessages([...messages, createMessage(first + messages.length, "The next run starts.")])
          }
        >
          Receive a message
        </Button>
      </Inline>
    </Stack>
  );
}
