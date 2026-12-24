import { useState } from "react";
import { Stack, Text, TextField } from "@cofob/design-system-react";

export function TextFieldControlledExample() {
  const [slug, setSlug] = useState("field-notes");

  return (
    <Stack gap="sm">
      <TextField label="Address" name="slug" value={slug} onChange={(event) => setSlug(event.target.value)} />
      <Text tone="muted">example.com/{slug}</Text>
    </Stack>
  );
}
