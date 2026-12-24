import { useState } from "react";
import { Stack, Text, TimeField } from "@cofob/design-system-react";

export function TimeFieldControlledExample() {
  const [time, setTime] = useState("18:00");

  return (
    <Stack gap="sm">
      <TimeField label="Reminder" name="reminder" value={time} onValueChange={setTime} />
      <Text>{time ? `Every day at ${time}` : "No reminder"}</Text>
    </Stack>
  );
}
