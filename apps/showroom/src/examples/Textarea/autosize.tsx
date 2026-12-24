import { Stack, Textarea } from "@cofob/design-system-react";

export function TextareaAutosizeExample() {
  return (
    <Stack>
      <Textarea label="Message" name="message" autosize rows={2} maxRows={6} />
    </Stack>
  );
}
