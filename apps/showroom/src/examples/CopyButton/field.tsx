import { CopyButton, Inline, TextField } from "@cofob/design-system-react";

const url = "https://example.com/join/k3v9";

export function CopyButtonFieldExample() {
  return (
    <Inline gap="sm" align="end">
      <TextField label="Invite link" value={url} readOnly />
      <CopyButton value={url} containerClassName="invite-copy" />
    </Inline>
  );
}
