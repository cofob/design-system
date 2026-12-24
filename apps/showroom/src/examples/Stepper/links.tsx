import { Stepper } from "@cofob/design-system-react";

const steps = [
  { id: "plan", label: "Plan", href: "/order/plan/" },
  { id: "details", label: "Details", href: "/order/details/" },
  { id: "summary", label: "Summary", href: "/order/summary/", disabled: true },
];

export function StepperLinksExample() {
  return <Stepper label="Order" currentStep="details" items={steps} />;
}
