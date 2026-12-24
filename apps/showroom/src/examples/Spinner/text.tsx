import { Inline, Spinner } from "@cofob/design-system-react";

export function SpinnerTextExample() {
  return (
    <Inline gap="sm" role="status">
      <Spinner size="sm" aria-hidden="true" />
      Saving
    </Inline>
  );
}
