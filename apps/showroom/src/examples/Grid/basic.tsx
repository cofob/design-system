import { Card, Grid } from "@cofob/design-system-react";

export function GridExample() {
  return (
    <Grid columns={3}>
      <Card>Drafts</Card>
      <Card>Published</Card>
      <Card>Archived</Card>
    </Grid>
  );
}
