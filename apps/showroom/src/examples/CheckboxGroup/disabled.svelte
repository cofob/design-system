<script lang="ts">
  import { CheckboxGroup, Stack } from "@cofob/design-system-svelte";

  const formats = [
    { value: "csv", label: "CSV" },
    { value: "json", label: "JSON" },
  ];
  const addons = [
    { value: "backup", label: "Backups" },
    { value: "support", label: "Support", disabled: true },
  ];
</script>

<Stack>
  <CheckboxGroup name="formats" label="Export" options={formats} defaultValue={["csv"]} disabled />
  <CheckboxGroup name="addons" label="Add-ons" options={addons} />
</Stack>
