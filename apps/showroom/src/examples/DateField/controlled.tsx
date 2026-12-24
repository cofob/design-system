import { useState } from "react";
import { DateField, Inline } from "@cofob/design-system-react";

export function DateFieldControlledExample() {
  const [start, setStart] = useState("2026-08-10");
  const [end, setEnd] = useState("2026-08-14");

  return (
    <Inline>
      <DateField
        label="Check-in"
        name="check-in"
        value={start}
        onValueChange={(value) => {
          setStart(value);
          if (end && end < value) setEnd(value);
        }}
      />
      <DateField label="Check-out" name="check-out" min={start} value={end} onValueChange={setEnd} />
    </Inline>
  );
}
