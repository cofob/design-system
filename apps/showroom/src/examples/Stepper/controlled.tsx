import { useState } from "react";
import { Container, Stack, Stepper, Text } from "@cofob/design-system-react";

const steps = [
  { id: "address", label: "Address" },
  { id: "payment", label: "Payment" },
  { id: "confirm", label: "Confirm" },
];

export function StepperControlledExample() {
  const [step, setStep] = useState("address");
  return (
    <Container size="sm">
      <Stack>
        <Stepper label="Checkout" currentStep={step} items={steps} onStepChange={setStep} />
        <Text>Current step: {step}</Text>
      </Stack>
    </Container>
  );
}
