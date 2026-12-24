import { Stepper } from "@cofob/design-system-react";

const steps = [
  { id: "account", label: "Account" },
  { id: "domain", label: "Domain" },
  { id: "review", label: "Review" },
];

export function StepperExample() {
  return <Stepper label="Site setup" currentStep="domain" items={steps} />;
}
