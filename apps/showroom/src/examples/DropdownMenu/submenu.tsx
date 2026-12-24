import { DropdownMenu } from "@cofob/design-system-react";

const actions = [
  { id: "copy-link", label: "Copy link" },
  {
    id: "export",
    label: "Export",
    submenu: [
      { id: "pdf", label: "PDF" },
      { id: "csv", label: "CSV" },
    ],
  },
  { id: "print", label: "Print" },
];

export function DropdownMenuSubmenuExample() {
  return <DropdownMenu trigger="Share" items={actions} />;
}
