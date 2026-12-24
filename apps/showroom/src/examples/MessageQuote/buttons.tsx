import { useState } from "react";
import { MessageQuote, Stack, Text } from "@cofob/design-system-react";

export function MessageQuoteButtonsExample() {
  const [status, setStatus] = useState("");
  return (
    <Stack gap="sm">
      <MessageQuote
        author="Ada"
        leading={
          <img src="https://sticks.cfb.wtf/telegram-emoji/2764.first-frame.a9731b1d2017.webp" alt="" />
        }
        onSelect={() => setStatus("Opened")}
        onRemove={() => setStatus("Removed")}
        removeLabel="Cancel the answer"
      >
        Photo
      </MessageQuote>
      <Text role="status">{status}</Text>
    </Stack>
  );
}
