import { RelativeTime, Text } from "@cofob/design-system-react";

export function RelativeTimeBasicExample() {
  return (
    <Text>
      Last backup: <RelativeTime value="2020-03-14T09:26:00Z" />
    </Text>
  );
}
