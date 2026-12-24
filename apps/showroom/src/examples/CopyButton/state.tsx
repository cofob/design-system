import { useState } from "react";
import { CopyButton, Stack, Text } from "@cofob/design-system-react";
import type { CopyState } from "@cofob/design-system-css";

export function CopyButtonStateExample() {
  const [state, setState] = useState<CopyState>("idle");

  return (
    <Stack gap="sm">
      <CopyButton value="K7QM-42PX" copyResetAfter={5000} onCopyStateChange={setState} />
      <Text>State: {state}</Text>
    </Stack>
  );
}
