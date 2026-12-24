import { useState } from "react";
import { Stack, Tabs, Text } from "@cofob/design-system-react";

const periods = [
  { id: "day", label: "Day", content: "120 visits." },
  { id: "week", label: "Week", content: "940 visits." },
];

export function TabsControlledExample() {
  const [period, setPeriod] = useState("day");
  return (
    <Stack>
      <Tabs label="Visits" items={periods} value={period} onValueChange={setPeriod} />
      <Text>Selected: {period}</Text>
    </Stack>
  );
}
