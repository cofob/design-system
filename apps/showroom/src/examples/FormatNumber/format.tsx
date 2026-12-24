import { FormatNumber, Stack, Text } from "@cofob/design-system-react";

export function FormatNumberFormatExample() {
  return (
    <Stack gap="sm">
      <Text>
        Views: <FormatNumber value={1284300} format={{ notation: "compact" }} />
      </Text>
      <Text>
        Uptime: <FormatNumber value={0.9997} format={{ style: "percent", minimumFractionDigits: 2 }} />
      </Text>
      <Text>
        Price: <FormatNumber value={12.5} format={{ style: "currency", currency: "EUR" }} />
      </Text>
    </Stack>
  );
}
