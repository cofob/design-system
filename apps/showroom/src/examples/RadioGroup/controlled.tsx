import { useState } from "react";
import { RadioGroup, Stack, Text } from "@cofob/design-system-react";

const intervals = [
  { value: "hourly", label: "Hourly" },
  { value: "daily", label: "Daily" },
];

export function RadioGroupControlledExample() {
  const [interval, setInterval] = useState("daily");

  return (
    <Stack gap="sm">
      <RadioGroup
        name="interval"
        label="Summary"
        options={intervals}
        value={interval}
        onValueChange={setInterval}
      />
      <Text>Interval: {interval}</Text>
    </Stack>
  );
}
