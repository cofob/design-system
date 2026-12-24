import { DropdownMenu } from "@cofob/design-system-react";

const languages = [
  { id: "en", label: "English" },
  { id: "de", label: "German" },
];

export function DropdownMenuDefaultOpenExample() {
  return <DropdownMenu trigger="Language" items={languages} placement="right" defaultOpen />;
}
