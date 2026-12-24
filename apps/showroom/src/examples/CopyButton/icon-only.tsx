import { CopyButton, Inline } from "@cofob/design-system-react";

export function CopyButtonIconOnlyExample() {
  return (
    <Inline gap="sm">
      <code>8f3c2ab</code>
      <CopyButton value="8f3c2ab" copyLabel="Copy commit" iconOnly size="sm" variant="ghost" />
    </Inline>
  );
}
