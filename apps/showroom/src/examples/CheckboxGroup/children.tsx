import { Checkbox, CheckboxGroup } from "@cofob/design-system-react";

export function CheckboxGroupChildrenExample() {
  return (
    <CheckboxGroup name="allergies" label="Allergies">
      <Checkbox name="allergies" value="nuts" label="Nuts" />
      <Checkbox name="allergies" value="milk" label="Milk" />
      <input className="cf-input" name="otherAllergies" aria-label="Other allergies" placeholder="Other" />
    </CheckboxGroup>
  );
}
