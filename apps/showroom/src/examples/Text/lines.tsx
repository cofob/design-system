import { Stack, Text } from "@cofob/design-system-react";

const summary =
  "The new version starts faster, keeps the scroll position, and shows the date of each change. It also reads old configuration files, so you do not have to change them. Restart the server after the update.";

export function TextLinesExample() {
  return (
    <Stack style={{ maxInlineSize: "24rem" }}>
      <Text lines={1}>{summary}</Text>
      <Text lines={2}>{summary}</Text>
      <Text lines={3}>{summary}</Text>
    </Stack>
  );
}
