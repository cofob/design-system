<script lang="ts">
  import { LineChart } from "@cofob/design-system-svelte";
  import { getSky } from "../map/sky.svelte";
  import { skyObjects } from "../sky/objects";
  import { place } from "../sky/place";
  import { HOUR, MINUTE } from "../sky/time";
  import { getHorizontal } from "../sky/visibility";

  const sky = getSky();
  const POINTS = 80;

  const night = $derived(sky.night!);
  // The cursor moves in minutes from the first point.
  const start = $derived(Math.floor((night.sunset - HOUR / 2) / MINUTE) * MINUTE);
  const end = $derived(Math.ceil((night.sunrise + HOUR / 2) / MINUTE) * MINUTE);

  const objects = $derived.by(() => {
    const planets = skyObjects.filter(({ group }) => group === "planets");
    return sky.selected && !planets.includes(sky.selected) ? [...planets, sky.selected] : planets;
  });

  const curves = $derived(
    objects.map((object) => ({
      object,
      points: Array.from({ length: POINTS + 1 }, (_, index) => {
        const x = start + ((end - start) * index) / POINTS;
        return { x, y: getHorizontal(object, x).altitude };
      }),
    })),
  );
  const series = $derived(
    curves.map(({ object, points }) => ({
      label: object.name,
      points,
      muted: sky.selected !== undefined && object !== sky.selected,
    })),
  );
</script>

<LineChart
  class="altitude"
  label="Height above the horizon"
  {series}
  xType="time"
  minY={0}
  maxY={80}
  formatY={{ style: "unit", unit: "degree", unitDisplay: "narrow", maximumFractionDigits: 0 }}
  references={[{ label: "Dark", from: night.dark.start, to: night.dark.end }]}
  step={MINUTE}
  showLineLabels
  cursorMode="press"
  cursor={sky.time}
  onCursorChange={(time) => {
    if (time === null) return;
    sky.playing = false;
    sky.setTime(time);
  }}
  locale="en-GB"
  timeZone={place.timeZone}
/>

<style>
  @media (width >= 80rem) {
    :global(.altitude) {
      --cf-line-chart-height: 24rem;
    }
  }
</style>
