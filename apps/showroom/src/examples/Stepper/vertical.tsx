import { Stepper } from "@cofob/design-system-react";

const steps = [
  { id: "packed", label: "Packed", description: "14 July" },
  { id: "sent", label: "Sent", description: "15 July" },
  { id: "delivered", label: "Delivered", description: "Expected on 17 July" },
];

export function StepperVerticalExample() {
  return (
    <Stepper label="Delivery" orientation="vertical" completeLabel="Done" currentStep="sent" items={steps} />
  );
}
