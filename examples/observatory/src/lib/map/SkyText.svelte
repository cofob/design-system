<script lang="ts">
  import { Disclosure, Table, Text } from "@cofob/design-system-svelte";
  import { getDirection } from "../sky/angles";
  import { skyObjects } from "../sky/objects";
  import { getSunAltitude } from "../sky/sun";
  import { formatClock } from "../sky/time";
  import { getHorizontal } from "../sky/visibility";
  import { getSky } from "./sky.svelte";

  const sky = getSky();
  let open = $state(false);
  // Five minutes are enough for the text. While the time runs, it does not change with each picture.
  const time = $derived(Math.round(sky.time / 300_000) * 300_000);
  const rows = $derived(
    open && sky.now
      ? skyObjects
          .map((object) => ({ object, magnitude: object.getMagnitude(time), ...getHorizontal(object, time) }))
          .filter(({ magnitude, altitude }) => magnitude < 1.7 && altitude > 0)
          .sort((a, b) => b.altitude - a.altitude)
      : [],
  );
</script>

<Disclosure heading="The sky as text" bind:open>
  {#if rows.length > 0}
    <Text>
      {rows.length} bright objects are above the horizon at {formatClock(time)}, from the highest to the
      lowest.
      {getSunAltitude(time) > -4 ? "The Sun is too bright to see most of them." : ""}
    </Text>
    <Table label="Bright objects above the horizon" density="compact" minWidth="24rem">
      <thead>
        <tr
          ><th scope="col">Object</th><th scope="col">Type</th><th scope="col">Direction</th><th
            scope="col"
            data-numeric>Height</th
          ></tr
        >
      </thead>
      <tbody>
        {#each rows as { object, azimuth, altitude } (object.id)}
          <tr>
            <th scope="row">{object.name}</th>
            <td>{object.type}</td>
            <td>{getDirection(azimuth)}</td>
            <td data-numeric>{Math.round(altitude)}°</td>
          </tr>
        {/each}
      </tbody>
    </Table>
  {/if}
</Disclosure>
