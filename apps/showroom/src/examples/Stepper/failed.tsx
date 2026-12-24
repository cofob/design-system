import { Stepper } from "@cofob/design-system-react";

const steps = [
  { id: "build", label: "Build" },
  { id: "test", label: "Test", description: "2 tests failed", state: "error" as const },
  { id: "deploy", label: "Deploy" },
];

export function StepperFailedExample() {
  return <Stepper label="Release" errorLabel="Not passed" currentStep="test" items={steps} />;
}
