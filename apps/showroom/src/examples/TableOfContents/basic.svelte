<script lang="ts">
  import { Grid, Prose, TableOfContents } from "@cofob/design-system-svelte";

  const items = [
    { id: "install", label: "Install" },
    { id: "configure", label: "Configure" },
  ];
</script>

<Grid columns={2}>
  <TableOfContents {items} />
  <Prose>
    <h3 id="install">Install</h3>
    <p>Add the package.</p>
    <h3 id="configure">Configure</h3>
    <p>Set the theme.</p>
  </Prose>
</Grid>
