<script lang="ts">
  import { Inline, Radio, Text } from "@cofob/design-system-svelte";

  let view = $state("day");
</script>

<Inline role="group" aria-label="Calendar view">
  <Radio
    name="view"
    value="day"
    label="Day"
    checked={view === "day"}
    onCheckedChange={() => (view = "day")}
  />
  <Radio
    name="view"
    value="week"
    label="Week"
    checked={view === "week"}
    onCheckedChange={() => (view = "week")}
  />
  <Text as="span" tone="muted">View: {view}</Text>
</Inline>
