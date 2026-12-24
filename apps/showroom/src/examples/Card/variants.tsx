import { Card, Grid } from "@cofob/design-system-react";

export function CardVariantsExample() {
  return (
    <Grid columns={3} minColumnWidth="10rem">
      <Card variant="default">Default</Card>
      <Card variant="elevated">Elevated</Card>
      <Card variant="outlined">Outlined</Card>
    </Grid>
  );
}
