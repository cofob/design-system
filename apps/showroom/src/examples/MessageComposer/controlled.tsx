import { useState } from "react";
import { Button, Inline, MessageComposer, Stack, Text } from "@cofob/design-system-react";

export function MessageComposerControlledExample() {
  const [draft, setDraft] = useState("Thank you!");

  return (
    <Stack gap="sm">
      <MessageComposer
        label="Answer"
        value={draft}
        onValueChange={setDraft}
        onSend={() => {}}
        inputProps={{ maxLength: 200 }}
      />
      <Inline gap="sm">
        <Button variant="secondary" size="sm" onClick={() => setDraft("I will check it.")}>
          Use a template
        </Button>
        <Text>{draft.length} of 200</Text>
      </Inline>
    </Stack>
  );
}
