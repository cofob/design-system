<script lang="ts">
  import { UptimeBar } from "@cofob/design-system-svelte";
  import type { UptimePeriod } from "@cofob/design-system-svelte";

  const hours: UptimePeriod[] = [
    { label: "09:00", status: "Operational", tone: "success" },
    { label: "10:00", status: "Operational", tone: "success" },
    { label: "11:00", status: "Maintenance", tone: "info" },
    { label: "12:00", status: "Operational", tone: "success" },
  ];
</script>

<UptimeBar label="Database" periods={hours} summary="One hour of maintenance today" />
