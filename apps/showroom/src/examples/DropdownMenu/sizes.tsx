import { DropdownMenu, Inline } from "@cofob/design-system-react";

const views = [
  { id: "list", label: "List" },
  { id: "board", label: "Board" },
];

export function DropdownMenuSizesExample() {
  return (
    <Inline gap="sm">
      <DropdownMenu trigger="Small" items={views} size="sm" />
      <DropdownMenu trigger="Medium" items={views} size="md" />
      <DropdownMenu trigger="Large" items={views} size="lg" />
    </Inline>
  );
}
