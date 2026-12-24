import { useState } from "react";
import { Poll, Stack, Text } from "@cofob/design-system-react";

export function PollControlledExample() {
  const [value, setValue] = useState<readonly string[]>([]);
  return (
    <Stack gap="sm">
      <Poll
        lang="de"
        question="Tee oder Kaffee?"
        options={[
          { id: "tee", label: "Tee", votes: 2 },
          { id: "kaffee", label: "Kaffee", votes: 5 },
        ]}
        value={value}
        onValueChange={setValue}
        labels={{
          vote: "Abstimmen",
          change: "Stimme ändern",
          closed: "Beendet",
          votes: (count) => `Stimmen: ${count}`,
        }}
      />
      <Text role="status">Vote: {value.join(", ") || "none"}</Text>
    </Stack>
  );
}
