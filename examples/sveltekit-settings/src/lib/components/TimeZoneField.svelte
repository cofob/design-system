<script lang="ts">
  import { enhanced } from "$lib/enhanced.svelte";
  import { formatDate } from "@cofob/design-system-css";
  import { Combobox, Select } from "@cofob/design-system-svelte";

  let { value, zones, now }: { value: string; zones: readonly string[]; now: number } = $props();

  const options = $derived(
    zones.map((zone) => {
      const [region, ...place] = zone.split("/");
      return place.length === 0
        ? { value: zone, label: zone }
        : { value: zone, label: `${place.join(", ").replaceAll("_", " ")}, ${region}`, group: region };
    }),
  );
  let selected = $derived(value);
  const hint = $derived(
    zones.includes(selected)
      ? `The time there is ${formatDate(now, { timeZone: selected, timeStyle: "short" })}.`
      : undefined,
  );
</script>

{#if enhanced.current}
  <Combobox label="Time zone" name="timeZone" {options} bind:value={selected} {hint} />
{:else}
  <Select label="Time zone" name="timeZone" {options} {value} description={hint} />
{/if}
