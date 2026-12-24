import { RadioGroup } from "@cofob/design-system-react";

const visibility = [
  { value: "public", label: "Public", description: "Anyone can read it." },
  { value: "team", label: "Team", description: "Only members can read it." },
  { value: "private", label: "Private", disabled: true },
];

export function RadioGroupDescriptionsExample() {
  return (
    <RadioGroup
      name="visibility"
      label="Visibility"
      description="You can change this later."
      defaultValue="team"
      options={visibility}
    />
  );
}
