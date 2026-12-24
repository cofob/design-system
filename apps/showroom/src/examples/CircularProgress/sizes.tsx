import { CircularProgress, Inline } from "@cofob/design-system-react";

export function CircularProgressSizesExample() {
  return (
    <Inline gap="md">
      <CircularProgress size="sm" label="CPU" value={25} />
      <CircularProgress size="md" label="Memory" value={50} />
      <CircularProgress size="lg" label="Disk" value={75} />
    </Inline>
  );
}
