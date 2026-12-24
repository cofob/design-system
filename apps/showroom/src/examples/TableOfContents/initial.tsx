import { Grid, Prose, TableOfContents } from "@cofob/design-system-react";

const items = [
  { id: "summary", label: "Summary" },
  { id: "results", label: "Results" },
];

export function TableOfContentsInitialExample() {
  return (
    <Grid columns={2}>
      <TableOfContents label="Report" items={items} defaultActiveId="summary" />
      <Prose>
        <h3 id="summary">Summary</h3>
        <p>Pages load faster.</p>
        <h3 id="results">Results</h3>
        <p>The median is 0.8 s.</p>
      </Prose>
    </Grid>
  );
}
