import { useState } from "react";
import { SearchField, Stack } from "@cofob/design-system-react";

export function SearchFieldFilterExample() {
  const [query, setQuery] = useState("");
  const cities = ["Belgrade", "Berlin", "Lisbon"].filter((city) =>
    city.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <Stack gap="sm">
      <SearchField label="Filter cities" name="filter" value={query} onValueChange={setQuery} />
      <ul>
        {cities.map((city) => (
          <li key={city}>{city}</li>
        ))}
      </ul>
    </Stack>
  );
}
