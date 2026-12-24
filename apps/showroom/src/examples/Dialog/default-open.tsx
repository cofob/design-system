import { Dialog, Text } from "@cofob/design-system-react";

export function DialogDefaultOpenExample() {
  return (
    <Dialog defaultOpen title="Session expired">
      <Text>Sign in again to continue.</Text>
    </Dialog>
  );
}
