import { Select } from "@cofob/design-system-react";

const roles = [
  { value: "editor", label: "Editor" },
  { value: "viewer", label: "Viewer" },
];

export function SelectPlaceholderExample() {
  return (
    <Select
      label="Role"
      name="role"
      placeholder="Choose a role"
      hint="You can change it later."
      options={roles}
      required
    />
  );
}
