import { CheckboxGroup } from "@cofob/design-system-react";

const scopes = [
  { value: "read", label: "Read", description: "List and download files." },
  { value: "write", label: "Write", description: "Upload and delete files." },
];

export function CheckboxGroupDescriptionsExample() {
  return (
    <CheckboxGroup
      name="scopes"
      label="Token access"
      description="You can change this later."
      options={scopes}
    />
  );
}
