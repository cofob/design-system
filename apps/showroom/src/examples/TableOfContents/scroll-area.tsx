import { useState } from "react";
import { Grid, Prose, Stack, TableOfContents, Text } from "@cofob/design-system-react";

const items = [
  { id: "delivery", label: "Delivery" },
  { id: "returns", label: "Returns" },
  { id: "warranty", label: "Warranty" },
];

export function TableOfContentsScrollAreaExample() {
  const [section, setSection] = useState<string | null>(null);

  return (
    <Grid columns={2}>
      <Stack gap="sm">
        <TableOfContents label="Terms" items={items} activeId={section} onActiveChange={setSection} />
        <Text>Section: {section ?? "none"}</Text>
      </Stack>
      <Prose role="region" aria-label="Terms" tabIndex={0} style={{ blockSize: "12rem", overflowY: "auto" }}>
        <h3 id="delivery">Delivery</h3>
        <p>Orders leave the next day.</p>
        <h3 id="returns">Returns</h3>
        <p>You have 30 days.</p>
        <h3 id="warranty">Warranty</h3>
        <p>It lasts two years.</p>
      </Prose>
    </Grid>
  );
}
