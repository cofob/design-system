import { Inline, Spinner } from "@cofob/design-system-react";

export function SpinnerSizesExample() {
  return (
    <Inline gap="md">
      <Spinner size="sm" />
      <Spinner size="md" />
      <Spinner size="lg" />
    </Inline>
  );
}
