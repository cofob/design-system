import { PasswordInput } from "@cofob/design-system-react";

export function PasswordInputNewPasswordExample() {
  return (
    <PasswordInput
      label="New password"
      name="new-password"
      autoComplete="new-password"
      minLength={12}
      hint="At least 12 characters."
      required
    />
  );
}
