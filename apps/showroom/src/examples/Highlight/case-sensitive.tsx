import { Highlight, Text } from "@cofob/design-system-react";

export function HighlightCaseSensitiveExample() {
  return (
    <Text>
      <Highlight text="IT works, and it is fast." query="IT" caseSensitive />
    </Text>
  );
}
