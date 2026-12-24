import { CommandPalette } from "@cofob/design-system-react";

const people = [
  { id: "anna", label: "Anna Berg" },
  { id: "marta", label: "Marta Costa" },
  { id: "omar", label: "Omar Haddad" },
];

async function searchPeople(query: string) {
  await new Promise((resolve) => setTimeout(resolve, 400));
  const commands = people.filter(({ label }) => label.toLowerCase().includes(query.toLowerCase()));
  return [{ id: "people", label: "People", commands }];
}

export function CommandPaletteSearchExample() {
  return (
    <CommandPalette
      trigger="Find people"
      label="People"
      placeholder="Name"
      emptyLabel="No people found"
      loadingLabel="Loading people"
      errorLabel="Could not load people"
      search={searchPeople}
    />
  );
}
