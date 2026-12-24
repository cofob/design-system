import { Board } from "@cofob/design-system-react";

const columns = [
  { id: "monday", label: "Monday", items: [{ id: "soup", label: "Soup" }] },
  { id: "tuesday", label: "Tuesday", items: [{ id: "pasta", label: "Pasta" }] },
];

export function BoardStaticExample() {
  return <Board columns={columns}>{(meal) => meal.label}</Board>;
}
