import { useState } from "react";
import { MessageComposer, Stack, Text } from "@cofob/design-system-react";

export function MessageComposerExample() {
  const [sent, setSent] = useState("nothing");

  return (
    <Stack gap="sm">
      <MessageComposer onSend={setSent} />
      <Text>Sent: {sent}</Text>
    </Stack>
  );
}
