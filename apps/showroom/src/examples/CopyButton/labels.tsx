import { CopyButton } from "@cofob/design-system-react";

export function CopyButtonLabelsExample() {
  return (
    <CopyButton
      value="hello@example.com"
      copyLabel="Copy email"
      copiedLabel="Email copied"
      copyErrorLabel="Not copied"
      copiedMessage="Email address copied."
      copyErrorMessage="Allow clipboard access and try again."
    />
  );
}
