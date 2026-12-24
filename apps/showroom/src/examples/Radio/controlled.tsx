import { useState } from "react";
import { Inline, Radio, Text } from "@cofob/design-system-react";

export function RadioControlledExample() {
  const [view, setView] = useState("day");

  return (
    <Inline role="group" aria-label="Calendar view">
      <Radio
        name="view"
        value="day"
        label="Day"
        checked={view === "day"}
        onCheckedChange={() => setView("day")}
      />
      <Radio
        name="view"
        value="week"
        label="Week"
        checked={view === "week"}
        onCheckedChange={() => setView("week")}
      />
      <Text as="span" tone="muted">
        View: {view}
      </Text>
    </Inline>
  );
}
