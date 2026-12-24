import { useState } from "react";
import { Button, EmptyState, Stack, Text, TextField } from "@cofob/design-system-react";

const notes = ["Reading list", "Release plan", "Travel"];

export function EmptyStateSearchExample() {
  const [query, setQuery] = useState("Invoice");
  const results = notes.filter((note) => note.toLowerCase().includes(query.toLowerCase()));

  return (
    <Stack gap="md">
      <TextField label="Search notes" value={query} onChange={(event) => setQuery(event.target.value)} />
      {results.map((note) => (
        <Text key={note}>{note}</Text>
      ))}
      {results.length === 0 && (
        <EmptyState
          title="No results"
          description={`No note contains “${query}”.`}
          action={
            <Button size="sm" variant="secondary" onClick={() => setQuery("")}>
              Clear search
            </Button>
          }
        />
      )}
    </Stack>
  );
}
