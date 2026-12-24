<script lang="ts">
  import { ToggleGroup } from "@cofob/design-system-svelte";
</script>

<ToggleGroup
  label="Period"
  defaultValue={["week"]}
  items={[
    { value: "day", label: "Today" },
    { value: "week", label: "This week" },
    { value: "month", label: "This month" },
  ]}
/>
