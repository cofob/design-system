import { CopyButton, Inline } from "@cofob/design-system-react";

export function CopyButtonVariantsExample() {
  return (
    <Inline gap="sm">
      <CopyButton value="primary" copyLabel="Primary" variant="primary" />
      <CopyButton value="secondary" copyLabel="Secondary" variant="secondary" />
      <CopyButton value="ghost" copyLabel="Ghost" variant="ghost" />
      <CopyButton value="danger" copyLabel="Danger" variant="danger" />
    </Inline>
  );
}
