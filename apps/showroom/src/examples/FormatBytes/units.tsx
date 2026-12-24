import { FormatBytes, Stack, Text } from "@cofob/design-system-react";

export function FormatBytesUnitsExample() {
  return (
    <Stack gap="sm">
      <Text>
        Decimal: <FormatBytes value={1536000} />
      </Text>
      <Text>
        Binary: <FormatBytes value={1536000} units="binary" />
      </Text>
    </Stack>
  );
}
