import { Card, Grid, Link, Stat } from "@cofob/design-system-react";

export function StatCardsExample() {
  return (
    <Grid columns={2} minColumnWidth="12rem">
      <Card>
        <Stat label="Notes" value={312} description={<Link href="/notes/">All notes</Link>} />
      </Card>
      <Card>
        <Stat label="Drafts" value={7} description={<Link href="/drafts/">All drafts</Link>} />
      </Card>
    </Grid>
  );
}
