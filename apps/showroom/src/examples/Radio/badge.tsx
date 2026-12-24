import { Badge, Radio, Stack } from "@cofob/design-system-react";

export function RadioBadgeExample() {
  return (
    <Stack gap="sm" role="group" aria-label="Billing">
      <Radio name="billing" value="monthly" label="Monthly" defaultChecked />
      <Radio name="billing" value="yearly">
        Yearly{" "}
        <Badge size="sm" tone="success">
          Save 20%
        </Badge>
      </Radio>
    </Stack>
  );
}
