<script lang="ts">
  import { CheckboxGroup } from "@cofob/design-system-svelte";

  const days = [
    { value: "mon", label: "Mon" },
    { value: "wed", label: "Wed" },
    { value: "fri", label: "Fri" },
  ];
</script>

<CheckboxGroup name="days" label="Days" orientation="horizontal" options={days} />
