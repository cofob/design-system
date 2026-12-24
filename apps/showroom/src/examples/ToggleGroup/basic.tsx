import { ToggleGroup } from "@cofob/design-system-react";

export function ToggleGroupExample() {
  return (
    <ToggleGroup
      label="Period"
      defaultValue={["week"]}
      items={[
        { value: "day", label: "Today" },
        { value: "week", label: "This week" },
        { value: "month", label: "This month" },
      ]}
    />
  );
}
