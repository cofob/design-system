import { Combobox } from "@cofob/design-system-react";

const cities = ["Tallinn", "Tampere", "Tartu", "Turku"].map((label) => ({ value: label, label }));

async function findCities(query: string) {
  await new Promise((resolve) => setTimeout(resolve, 500));
  return cities.filter((city) => city.label.toLowerCase().includes(query.toLowerCase()));
}

export function ComboboxSearchExample() {
  return <Combobox label="City" placeholder="Type the name of a city" loadOptions={findCities} />;
}
