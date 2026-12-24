import { PasswordInput } from "@cofob/design-system-react";

export function PasswordInputLabelExample() {
  return (
    <PasswordInput
      label="API key"
      name="api-key"
      autoComplete="off"
      defaultValue="cf-example-key"
      toggleLabel="Show API key"
    />
  );
}
