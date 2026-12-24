import { useState } from "react";
import { Stack, Switch, Text } from "@cofob/design-system-react";

export function SwitchControlledExample() {
  const [online, setOnline] = useState(true);

  return (
    <Stack gap="sm">
      <Switch name="online" label="Show online status" checked={online} onCheckedChange={setOnline} />
      <Text>{online ? "Visible to your team" : "Hidden"}</Text>
    </Stack>
  );
}
