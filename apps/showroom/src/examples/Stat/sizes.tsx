import { Inline, Stat } from "@cofob/design-system-react";

export function StatSizesExample() {
  return (
    <Inline gap="lg" align="end">
      <Stat size="sm" label="Small" value={128} />
      <Stat size="md" label="Medium" value={128} />
      <Stat size="lg" label="Large" value={128} />
    </Inline>
  );
}
