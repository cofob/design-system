<script lang="ts">
  import { Tabs } from "@cofob/design-system-svelte";

  const plans = [
    { id: "month", label: "Monthly", content: "12 EUR each month." },
    { id: "year", label: "Yearly", content: "120 EUR each year." },
    { id: "team", label: "Team", content: "Not available yet.", disabled: true },
  ];
</script>

<Tabs label="Billing" tabs={plans} defaultValue="year" />
