import { Card, Split } from "@cofob/design-system-react";

export function SplitGapExample() {
  return (
    <Split gap="sm" side={<Card>Folders</Card>}>
      <Card>Messages</Card>
    </Split>
  );
}
