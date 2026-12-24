import { useState } from "react";
import { ChatThread, Stack, Text } from "@cofob/design-system-react";

const messages = [
  { id: "1", author: "Ada", text: "The door code is 4711." },
  { id: "2", author: "Jonas", text: "Thank you.", own: true },
];

export function ChatThreadSelectionExample() {
  const [selected, setSelected] = useState(["1"]);
  return (
    <Stack gap="sm">
      <ChatThread label="House" messages={messages} selected={selected} onSelectedChange={setSelected} />
      <Text role="status">{selected.length} selected</Text>
    </Stack>
  );
}
