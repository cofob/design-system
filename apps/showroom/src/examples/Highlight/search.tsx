import { useState } from "react";
import { Highlight, Stack, Text, TextField } from "@cofob/design-system-react";

const text = "The relay writes its log to standard output. Set a log level to get fewer lines.";

export function HighlightSearchExample() {
  const [query, setQuery] = useState("log");
  return (
    <Stack>
      <TextField
        label="Find in the text"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.currentTarget.value)}
      />
      <Text>
        <Highlight text={text} query={query} />
      </Text>
    </Stack>
  );
}
