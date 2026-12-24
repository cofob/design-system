import { Grid, Stat } from "@cofob/design-system-react";

export function StatTrendExample() {
  return (
    <Grid columns={3} minColumnWidth="10rem">
      <Stat
        label="Build time"
        value="42 s"
        trend={{ value: "6 s", direction: "down", tone: "success" }}
        description="vs last week"
      />
      <Stat
        label="Error rate"
        value="1.8%"
        trend={{ value: "0.4%", direction: "up", tone: "danger" }}
        description="vs last week"
      />
      <Stat
        label="Open issues"
        value={14}
        trend={{ value: "0", direction: "flat", label: "Unchanged" }}
        description="vs last week"
      />
    </Grid>
  );
}
