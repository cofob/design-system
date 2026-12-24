import { CircularProgress, Inline } from "@cofob/design-system-react";

export function CircularProgressHiddenValueExample() {
  return (
    <Inline gap="sm">
      <CircularProgress size="sm" label="Upload" value={40} showValue={false} />
      Uploading 2 of 5 files
    </Inline>
  );
}
