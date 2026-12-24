import { Button, Log, Stack } from "@cofob/design-system-react";
import { useState } from "react";

export function LogNewLinesExample() {
  const [count, setCount] = useState(12);
  const lines = Array.from({ length: count }, (_, index) => ({
    id: index,
    text: `Copied file ${index + 1}`,
  }));
  return (
    <Stack>
      <Log label="Copied files" lines={lines} style={{ maxBlockSize: "10rem" }} />
      <Button onClick={() => setCount(count + 1)}>Copy a file</Button>
    </Stack>
  );
}
