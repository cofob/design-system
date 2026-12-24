import { useState } from "react";
import { SearchField, Stack, Text } from "@cofob/design-system-react";

export function SearchFieldSubmitExample() {
  const [query, setQuery] = useState("");

  return (
    <Stack gap="sm">
      <SearchField label="Search documents" name="documents" onSearch={setQuery} />
      <Text>{query ? `Results for ${query}` : "Press Enter to search."}</Text>
    </Stack>
  );
}
