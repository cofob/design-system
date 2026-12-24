<script lang="ts">
  import {
    Button,
    EmptyState,
    Pagination,
    Section,
    SegmentedControl,
    Skeleton,
    Stack,
    Table,
    TableEmpty,
    TableSortHeader,
  } from "@cofob/design-system-svelte";
  import { getSky } from "../map/sky.svelte";
  import { getDirection } from "../sky/angles";
  import { getEquipment, type SkyObject } from "../sky/objects";
  import { formatClock, formatDate } from "../sky/time";
  import { getVisibleObjects, type Visibility } from "../sky/visibility";
  import AltitudeChart from "./AltitudeChart.svelte";

  const sky = getSky();
  const PAGE_SIZE = 10;

  const values: Record<string, (row: Visibility) => number | string> = {
    name: ({ object }) => object.name,
    best: ({ best }) => best,
    altitude: ({ altitude }) => altitude,
    magnitude: ({ magnitude }) => magnitude,
  };

  let group = $state("all");
  let sort = $state<{ column: string; direction: "ascending" | "descending" } | null>(null);
  let page = $state(1);

  const visible = $derived(sky.night ? getVisibleObjects(sky.night) : []);
  const found = $derived(visible.filter(({ object }) => group === "all" || object.group === group));
  const sorted = $derived.by(() => {
    if (!sort) return found;
    const get = values[sort.column];
    const sign = sort.direction === "ascending" ? 1 : -1;
    return found.toSorted((a, b) => (get(a) < get(b) ? -sign : get(a) > get(b) ? sign : 0));
  });
  const pages = $derived(Math.max(1, Math.ceil(sorted.length / PAGE_SIZE)));
  const current = $derived(Math.min(page, pages));
  const rows = $derived(sorted.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE));

  const description = $derived(
    sky.night &&
      `Night of ${formatDate(sky.date)}. It is dark from ${formatClock(sky.night.dark.start)} to ${formatClock(sky.night.dark.end)}.`,
  );

  function show(object: SkyObject, time: number) {
    sky.show(object, time);
    document.querySelector("#map")!.scrollIntoView({ block: "start" });
  }
</script>

<Section id="visible" title="Visible objects" {description} spacing="lg">
  <Stack gap="lg">
    {#if sky.night}
      <AltitudeChart />
    {:else}
      <Skeleton width="100%" height="24rem" />
    {/if}
    <SegmentedControl
      label="Objects"
      labelHidden
      size="sm"
      options={[
        { value: "all", label: "All" },
        { value: "planets", label: "Solar system" },
        { value: "stars", label: "Stars" },
        { value: "deep-sky", label: "Deep sky" },
      ]}
      bind:value={group}
      onValueChange={() => (page = 1)}
    />
    <Table verticalAlign="middle" label="Objects of the night" minWidth="46rem" bind:sort>
      <thead>
        <tr>
          <TableSortHeader column="name">Object</TableSortHeader>
          <th scope="col">Type</th>
          <TableSortHeader column="best" data-numeric>Best time</TableSortHeader>
          <TableSortHeader column="altitude" data-numeric>Height</TableSortHeader>
          <th scope="col">Direction</th>
          <TableSortHeader column="magnitude" data-numeric>Magnitude</TableSortHeader>
          <th scope="col">Seen with</th>
          <th scope="col">Map</th>
        </tr>
      </thead>
      {#if !sky.night}
        <tbody aria-busy="true">
          {#each { length: PAGE_SIZE }, row (row)}
            <tr><td colspan="8"><Skeleton /></td></tr>
          {/each}
        </tbody>
      {:else if rows.length === 0}
        <TableEmpty columns={8}>
          <EmptyState
            title="Nothing in this group"
            description="No object of this group is above the hills in the dark hours."
          >
            {#snippet action()}<Button variant="secondary" onclick={() => (group = "all")}
                >Show all objects</Button
              >{/snippet}
          </EmptyState>
        </TableEmpty>
      {:else}
        <tbody>
          {#each rows as { object, best, altitude, azimuth, magnitude } (object.id)}
            <tr>
              <th scope="row">{object.name}</th>
              <td>{object.type}</td>
              <td data-numeric>{formatClock(best)}</td>
              <td data-numeric>{Math.round(altitude)}°</td>
              <td>{getDirection(azimuth)}</td>
              <td data-numeric>{object.id === "moon" ? "" : magnitude.toFixed(1).replace("-", "−")}</td>
              <td>{getEquipment(magnitude)}</td>
              <td>
                <Button
                  variant="secondary"
                  size="sm"
                  aria-label={`Show ${object.name} on the map`}
                  onclick={() => show(object, best)}>Show</Button
                >
              </td>
            </tr>
          {/each}
        </tbody>
      {/if}
    </Table>
    {#if pages > 1}
      <Pagination
        label="Pages of objects"
        page={current}
        totalPages={pages}
        onPageChange={(next) => (page = next)}
      />
    {/if}
  </Stack>
</Section>
