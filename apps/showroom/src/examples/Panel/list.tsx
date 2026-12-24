import { List, Panel, SearchField, StatusBar } from "@cofob/design-system-react";
import { useState } from "react";

const files = [
  "about.md",
  "blog.md",
  "contact.md",
  "index.md",
  "news.md",
  "photos.md",
  "projects.md",
  "uses.md",
];

export function PanelListExample() {
  const [query, setQuery] = useState("");
  const found = files.filter((file) => file.includes(query.toLowerCase()));
  return (
    <div style={{ blockSize: "14rem" }}>
      <Panel
        aria-label="Pages"
        toolbar={
          <SearchField
            aria-label="Search pages"
            placeholder="Search pages"
            size="sm"
            value={query}
            onValueChange={setQuery}
          />
        }
        footer={<StatusBar>{found.length} pages</StatusBar>}
      >
        <List variant="plain" items={found.map((file) => ({ id: file, title: file }))} />
      </Panel>
    </div>
  );
}
