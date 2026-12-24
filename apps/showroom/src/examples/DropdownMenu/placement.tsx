import { DropdownMenu, Inline } from "@cofob/design-system-react";

const formats = [
  { id: "pdf", label: "PDF" },
  { id: "csv", label: "CSV" },
];

export function DropdownMenuPlacementExample() {
  return (
    <Inline gap="sm">
      <DropdownMenu trigger="Top" items={formats} placement="top" />
      <DropdownMenu trigger="Right" items={formats} placement="right" />
      <DropdownMenu trigger="Bottom" items={formats} placement="bottom" />
      <DropdownMenu trigger="Left" items={formats} placement="left" />
    </Inline>
  );
}
