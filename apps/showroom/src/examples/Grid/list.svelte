<script lang="ts">
  import { Card, Grid } from "@cofob/design-system-svelte";
</script>

<Grid as="ul" columns={2} gap="sm" aria-label="Packages">
  <li>
    <Card>CSS</Card>
  </li>
  <li>
    <Card>React</Card>
  </li>
  <li>
    <Card>Svelte</Card>
  </li>
  <li>
    <Card>Stickers</Card>
  </li>
</Grid>
