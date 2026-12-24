import { DescriptionList, Kbd } from "@cofob/design-system-react";

const shortcuts = [
  { term: "Search", description: <Kbd keys={["Ctrl", "K"]} /> },
  { term: "Save", description: <Kbd keys={["Ctrl", "S"]} /> },
];

export function KbdListExample() {
  return <DescriptionList items={shortcuts} layout="side-by-side" />;
}
