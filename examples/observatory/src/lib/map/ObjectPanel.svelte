<script lang="ts">
  import { DescriptionList, IconButton, Panel } from "@cofob/design-system-svelte";
  import { X } from "@lucide/svelte";
  import { getDirection } from "../sky/angles";
  import { getEquipment } from "../sky/objects";
  import { getSky } from "./sky.svelte";

  const sky = getSky();
  const object = $derived(sky.selected!);
  const position = $derived(sky.selectedPosition!);
  const items = $derived([
    {
      term: "Position",
      description:
        position.altitude > 0
          ? `${Math.round(position.altitude)}° above the horizon, ${getDirection(position.azimuth)}`
          : `Below the horizon, ${getDirection(position.azimuth)}`,
    },
    ...object.getDetails(sky.time),
    { term: "Seen with", description: getEquipment(object.getMagnitude(sky.time)) },
  ]);
</script>

<Panel title={object.name} aria-live="polite">
  {#snippet actions()}
    <IconButton label="Close" variant="ghost" size="sm" onclick={() => sky.select(undefined)}
      ><X /></IconButton
    >
  {/snippet}
  <DescriptionList layout="side-by-side" termWidth="6.5rem" {items} />
</Panel>
