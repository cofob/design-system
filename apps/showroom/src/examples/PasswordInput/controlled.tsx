import { useState } from "react";
import { PasswordInput, Stack, Text } from "@cofob/design-system-react";

export function PasswordInputControlledExample() {
  const [value, setValue] = useState("");

  return (
    <Stack gap="sm">
      <PasswordInput
        label="Passphrase"
        name="passphrase"
        autoComplete="new-password"
        value={value}
        onValueChange={setValue}
      />
      <Text>{value.length < 12 ? "Too short" : "Long enough"}</Text>
    </Stack>
  );
}
