<script lang="ts">
  import { Calendar, VisuallyHidden } from "@cofob/design-system-svelte";
  import { getMoon, getPhaseName } from "../sky/moon";
  import MoonPhase from "../sky/MoonPhase.svelte";
  import { fromLocal } from "../sky/time";
  import { getBookings } from "./bookings.svelte";
  import { describeSky, type Forecast } from "./forecast";
  import type { PublicNight } from "./nights";

  interface Props {
    nights: PublicNight[];
    selected: string;
    /** Date of the present day at the observatory. */
    today: string;
    forecast: Record<string, Forecast> | "loading" | "failed";
    onselect: (date: string) => void;
  }

  let { nights, selected, today, forecast, onselect }: Props = $props();
  const bookings = getBookings();
  const byDate = $derived(new Map(nights.map((night) => [night.date, night])));

  const getFree = (night: PublicNight) =>
    night.sessions.reduce((sum, session) => sum + bookings.getFree(session), 0);

  function describe(date: string, phase: string) {
    const weather = typeof forecast === "object" ? forecast[date] : undefined;
    return [phase, weather && describeSky(weather).label].filter(Boolean).join(", ").toLowerCase();
  }
</script>

<Calendar
  value={selected}
  min={nights[0].date}
  max={nights.at(-1)!.date}
  {today}
  isDateDisabled={(date) => !byDate.has(date)}
  locale="en-GB"
  onValueChange={onselect}
>
  {#snippet renderDay(date)}
    {@const night = byDate.get(date)}
    {@const moon = getMoon(fromLocal(date, "21:00"))}
    <span class="moon" class:closed={!night}><MoonPhase {...moon} /></span>
    {#if night}{@const free = getFree(night)}{free ? `${free} free` : "Full"}<VisuallyHidden
        >{free ? " places" : ""}, {describe(date, getPhaseName(moon.phase))}</VisuallyHidden
      >{/if}
  {/snippet}
</Calendar>

<style>
  .moon {
    display: block;
    margin-block-end: var(--cf-space-1);
  }

  .closed {
    opacity: 0.45;
  }
</style>
