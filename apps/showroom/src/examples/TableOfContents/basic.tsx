import { Grid, Prose, TableOfContents } from "@cofob/design-system-react";

const items = [
  { id: "install", label: "Install" },
  { id: "configure", label: "Configure" },
];

export function TableOfContentsExample() {
  return (
    <Grid columns={2}>
      <TableOfContents items={items} />
      <Prose>
        <h3 id="install">Install</h3>
        <p>Add the package.</p>
        <h3 id="configure">Configure</h3>
        <p>Set the theme.</p>
      </Prose>
    </Grid>
  );
}
