import { Checkbox } from "@cofob/design-system-react";

export function CheckboxDescriptionExample() {
  return (
    <Checkbox
      name="drafts"
      label="Include drafts"
      description="Show notes that are not published."
      defaultChecked
    />
  );
}
