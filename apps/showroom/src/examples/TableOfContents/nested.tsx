import { Grid, Prose, TableOfContents } from "@cofob/design-system-react";

const items = [
  {
    id: "theme",
    label: "Theme",
    children: [
      { id: "colors", label: "Colors" },
      { id: "dark-mode", label: "Dark mode" },
    ],
  },
  { id: "release", label: "Release" },
];

export function TableOfContentsNestedExample() {
  return (
    <Grid columns={2}>
      <TableOfContents label="Contents" items={items} />
      <Prose>
        <h3 id="theme">Theme</h3>
        <h4 id="colors">Colors</h4>
        <p>Use the color tokens.</p>
        <h4 id="dark-mode">Dark mode</h4>
        <p>It follows the system.</p>
        <h3 id="release">Release</h3>
        <p>Build and publish.</p>
      </Prose>
    </Grid>
  );
}
