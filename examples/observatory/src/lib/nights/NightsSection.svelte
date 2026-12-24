<script lang="ts">
  import { Section, Skeleton, Split, Stack } from "@cofob/design-system-svelte";
  import { getSky } from "../map/sky.svelte";
  import { getDate } from "../sky/time";
  import BookingDialog from "./BookingDialog.svelte";
  import { getBookings } from "./bookings.svelte";
  import BookingList from "./BookingList.svelte";
  import NightCalendar from "./NightCalendar.svelte";
  import NightDetails from "./NightDetails.svelte";
  import { loadForecast, type Forecast } from "./forecast";
  import { getPublicNights, type Session } from "./nights";

  const sky = getSky();
  const bookings = getBookings();
  const nights = $derived(sky.now ? getPublicNights(sky.now) : []);

  let selectedDate = $state<string>();
  const selected = $derived(nights.find(({ date }) => date === selectedDate) ?? nights[0]);

  let forecast = $state.raw<Record<string, Forecast> | "loading" | "failed">("loading");
  async function load(now: number) {
    forecast = "loading";
    forecast = await loadForecast(getDate(now)).catch(() => "failed" as const);
  }
  $effect(() => {
    if (sky.now) void load(sky.now);
  });

  let dialogOpen = $state(false);
  let session = $state.raw<Session>();

  function book(next: Session) {
    session = next;
    dialogOpen = true;
  }

  function select(date: string) {
    selectedDate = date;
    sky.setDate(date);
  }
</script>

{#snippet details()}
  {#if selected}
    <NightDetails night={selected} {forecast} onbook={book} onretry={() => load(sky.now!)} />
  {:else}
    <Skeleton width="100%" height="28rem" />
  {/if}
{/snippet}

<Section
  id="nights"
  title="Nights"
  description="You can book ten weeks ahead. If the sky is cloudy, we send an email at 16:00 on the same day, and you can move the booking. There are no nights from 10 May to 5 August, because the sky does not become dark."
  spacing="lg"
>
  <Stack gap="lg">
    {#if bookings.items.length > 0}
      <BookingList />
    {/if}
    <Split sidePosition="end" sideWidth="max(20rem, 40%)" side={details}>
      {#if selected}
        <NightCalendar
          {nights}
          selected={selected.date}
          today={getDate(sky.now!)}
          {forecast}
          onselect={select}
        />
      {:else}
        <Skeleton width="100%" height="28rem" />
      {/if}
    </Split>
  </Stack>
</Section>

{#if session}
  <BookingDialog bind:open={dialogOpen} {session} {nights} />
{/if}
