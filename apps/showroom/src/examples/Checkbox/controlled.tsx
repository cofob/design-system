import { useState } from "react";
import { Button, Checkbox, Stack } from "@cofob/design-system-react";

export function CheckboxControlledExample() {
  const [confirmed, setConfirmed] = useState(false);

  return (
    <Stack align="start">
      <Checkbox
        name="confirmed"
        label="I saved the recovery codes"
        checked={confirmed}
        onChange={(event) => setConfirmed(event.target.checked)}
      />
      <Button disabled={!confirmed}>Continue</Button>
    </Stack>
  );
}
