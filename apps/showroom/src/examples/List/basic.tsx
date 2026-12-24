import { List } from "@cofob/design-system-react";

const storage = [
  { id: "photos", title: "Photos", description: "1,204 files", trailing: "18 GB" },
  { id: "documents", title: "Documents", description: "86 files", trailing: "420 MB" },
];

export function ListExample() {
  return <List items={storage} />;
}
