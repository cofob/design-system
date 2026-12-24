import { SegmentedControl } from "@cofob/design-system-react";

const views = [
  { value: "list", label: "List" },
  { value: "board", label: "Board" },
  { value: "calendar", label: "Calendar" },
];

export function SegmentedControlExample() {
  return <SegmentedControl label="View" options={views} defaultValue="list" />;
}
