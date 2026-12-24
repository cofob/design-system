import { useState } from "react";
import { Button, Stack, Tree } from "@cofob/design-system-react";

const regions = [
  {
    id: "europe",
    label: "Europe",
    children: [
      { id: "frankfurt", label: "Frankfurt" },
      { id: "paris", label: "Paris" },
    ],
  },
  { id: "asia", label: "Asia", children: [{ id: "tokyo", label: "Tokyo" }] },
];

export function TreeExpandedExample() {
  const [expanded, setExpanded] = useState<readonly string[]>([]);
  const allOpen = expanded.length === regions.length;

  return (
    <Stack gap="sm" align="start">
      <Button
        variant="secondary"
        size="sm"
        onClick={() => setExpanded(allOpen ? [] : regions.map(({ id }) => id))}
      >
        {allOpen ? "Close all" : "Open all"}
      </Button>
      <Tree label="Regions" items={regions} expanded={expanded} onExpandedChange={setExpanded} />
    </Stack>
  );
}
