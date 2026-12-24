import { useState } from "react";
import { Button, Progress, Stack } from "@cofob/design-system-react";

export function ProgressControlledExample() {
  const [step, setStep] = useState(1);

  return (
    <Stack gap="sm" align="start">
      <Progress label="Setup" value={step} max={5} valueLabel={`Step ${step} of 5`} />
      <Button size="sm" onClick={() => setStep((step % 5) + 1)}>
        Next step
      </Button>
    </Stack>
  );
}
