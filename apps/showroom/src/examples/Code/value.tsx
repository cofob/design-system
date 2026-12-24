import { Code, Text } from "@cofob/design-system-react";

export function CodeValueExample() {
  return (
    <Text>
      The change is in commit{" "}
      <Code copyable copyValue="4f1c2ab9d07e35c8b1f6a2d4e90c7b8135fa6e02">
        4f1c2ab
      </Code>
      .
    </Text>
  );
}
