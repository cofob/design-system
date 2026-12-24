<script lang="ts">
  import { Card, Grid, Link, Stat } from "@cofob/design-system-svelte";
</script>

<Grid columns={2} minColumnWidth="12rem">
  <Card>
    <Stat label="Notes" value={312}>
      {#snippet description()}<Link href="/notes/">All notes</Link>{/snippet}
    </Stat>
  </Card>
  <Card>
    <Stat label="Drafts" value={7}>
      {#snippet description()}<Link href="/drafts/">All drafts</Link>{/snippet}
    </Stat>
  </Card>
</Grid>
