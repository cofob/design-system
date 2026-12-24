import { Radio, RadioGroup } from "@cofob/design-system-react";

export function RadioGroupChildrenExample() {
  return (
    <RadioGroup name="deadline" label="Deadline">
      <Radio name="deadline" value="none" label="None" defaultChecked />
      <Radio name="deadline" value="date" label="On a date" />
      <input className="cf-input" type="date" name="deadlineDate" aria-label="Deadline date" />
    </RadioGroup>
  );
}
