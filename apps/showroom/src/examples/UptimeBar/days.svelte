<script lang="ts">
  import { formatDate } from "@cofob/design-system-css";
  import { UptimeBar } from "@cofob/design-system-svelte";
  import type { UptimePeriod } from "@cofob/design-system-svelte";

  const incidents: Partial<Record<number, Omit<UptimePeriod, "label">>> = {
    0: { status: "No data", tone: "neutral" },
    41: { status: "Degraded", tone: "warning", description: "slow responses for 25 minutes" },
    72: { status: "Down", tone: "danger", description: "14 minutes" },
  };
  const days: UptimePeriod[] = Array.from({ length: 90 }, (_, index) => ({
    label: formatDate(Date.UTC(2026, 8, 1 + index)),
    status: "Operational",
    tone: "success",
    ...incidents[index],
  }));
</script>

<UptimeBar label="Website" valueLabel="99.97%" periods={days} />
