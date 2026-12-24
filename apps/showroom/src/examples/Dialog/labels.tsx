import { Dialog, Text } from "@cofob/design-system-react";

export function DialogLabelsExample() {
  return (
    <Dialog trigger={3} triggerLabel="Open 3 comments" title="Comments" closeLabel="Close comments">
      <Text>Three comments are open.</Text>
    </Dialog>
  );
}
