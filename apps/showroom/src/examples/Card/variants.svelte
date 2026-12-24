<script lang="ts">
  import { Card, Grid } from "@cofob/design-system-svelte";
</script>

<Grid columns={3} minColumnWidth="10rem">
  <Card variant="default">Default</Card>
  <Card variant="elevated">Elevated</Card>
  <Card variant="outlined">Outlined</Card>
</Grid>
