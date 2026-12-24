import { Card, Grid } from "@cofob/design-system-react";

export function GridColumnWidthExample() {
  return (
    <Grid minColumnWidth="8rem">
      <Card>January</Card>
      <Card>February</Card>
      <Card>March</Card>
      <Card>April</Card>
    </Grid>
  );
}
