import { RadioGroup } from "@cofob/design-system-react";

const plans = [
  { value: "starter", label: "Starter" },
  { value: "pro", label: "Pro" },
];

export function RadioGroupExample() {
  return <RadioGroup name="plan" label="Plan" defaultValue="pro" options={plans} />;
}
