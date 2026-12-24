import { useState } from "react";
import { Container, SearchResultCard, Stack, TextField } from "@cofob/design-system-react";

const posts = [
  { href: "/blog/backups/", title: "How I test backups" },
  { href: "/blog/fonts/", title: "How to subset a font" },
];

export function SearchResultCardSearchExample() {
  const [query, setQuery] = useState("font");
  const results = posts.filter((post) => post.title.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <Container size="sm">
      <Stack>
        <TextField
          label="Search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
        />
        {results.map((post) => (
          <SearchResultCard key={post.href} result={post} query={query} />
        ))}
      </Stack>
    </Container>
  );
}
