import { useState } from "react";
import { Stack, Text, Textarea } from "@cofob/design-system-react";

export function TextareaControlledExample() {
  const [text, setText] = useState("mira@example.com");

  return (
    <Stack gap="sm">
      <Textarea
        label="Recipients"
        name="recipients"
        hint="One address on each line."
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <Text>Recipients: {text.split("\n").filter(Boolean).length}</Text>
    </Stack>
  );
}
