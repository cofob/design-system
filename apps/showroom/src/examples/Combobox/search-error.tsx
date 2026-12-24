import { Combobox } from "@cofob/design-system-react";

async function findPeople(): Promise<never> {
  await new Promise((resolve) => setTimeout(resolve, 500));
  throw new Error("Offline");
}

export function ComboboxSearchErrorExample() {
  return (
    <Combobox
      label="Person"
      loadOptions={findPeople}
      labels={{ loading: "Searching", loadError: "Search is offline. Try again later." }}
    />
  );
}
