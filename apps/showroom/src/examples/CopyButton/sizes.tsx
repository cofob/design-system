import { CopyButton, Inline } from "@cofob/design-system-react";

export function CopyButtonSizesExample() {
  return (
    <Inline gap="sm">
      <CopyButton value="small" copyLabel="Small" size="sm" />
      <CopyButton value="medium" copyLabel="Medium" size="md" />
      <CopyButton value="large" copyLabel="Large" size="lg" />
    </Inline>
  );
}
