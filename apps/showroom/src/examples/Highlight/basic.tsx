import { Highlight, Text } from "@cofob/design-system-react";

export function HighlightExample() {
  return (
    <Text>
      <Highlight text="Back up the database before you move the backup server." query="back" />
    </Text>
  );
}
