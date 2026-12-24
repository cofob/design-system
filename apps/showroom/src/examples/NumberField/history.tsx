import { useState } from "react";
import { Button, NumberField, Stack } from "@cofob/design-system-react";

export function NumberFieldHistoryExample() {
  const [radius, setRadius] = useState(8);
  const [history, setHistory] = useState([8]);

  return (
    <Stack gap="sm" align="start">
      <NumberField
        label="Radius"
        name="radius"
        unit="px"
        scrub
        min={0}
        max={60}
        value={radius}
        onValueChange={(value) => setRadius(value ?? 0)}
        onValueCommit={(value) => setHistory([...history, value ?? 0])}
      />
      <div style={{ inlineSize: 120, blockSize: 120, border: "2px solid", borderRadius: radius }} />
      <Button
        variant="secondary"
        disabled={history.length === 1}
        onClick={() => {
          setHistory(history.slice(0, -1));
          setRadius(history.at(-2)!);
        }}
      >
        Undo ({history.length - 1})
      </Button>
    </Stack>
  );
}
