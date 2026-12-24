<script lang="ts">
  import { Card, Grid } from "@cofob/design-system-svelte";
</script>

<Grid columns={4} minColumnWidth="8rem">
  <Card padding="none">None</Card>
  <Card padding="sm">Small</Card>
  <Card padding="md">Medium</Card>
  <Card padding="lg">Large</Card>
</Grid>
