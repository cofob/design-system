<script lang="ts">
  import {
    Alert,
    Badge,
    Button,
    DescriptionList,
    Heading,
    Inline,
    List,
    Meter,
    Skeleton,
    Stack,
    StatusIndicator,
    Text,
    type ListItem,
  } from "@cofob/design-system-svelte";
  import { getMoon, getPhaseName } from "../sky/moon";
  import MoonPhase from "../sky/MoonPhase.svelte";
  import { formatClock, formatDate } from "../sky/time";
  import { getVisibleObjects } from "../sky/visibility";
  import { getBookings } from "./bookings.svelte";
  import { describeSky, FORECAST_DAYS, type Forecast } from "./forecast";
  import { PLACES, type PublicNight, type Session } from "./nights";

  interface Props {
    night: PublicNight;
    forecast: Record<string, Forecast> | "loading" | "failed";
    onbook: (session: Session) => void;
    onretry: () => void;
  }

  let { night, forecast, onbook, onretry }: Props = $props();
  const bookings = getBookings();
  const moon = $derived(getMoon(night.sessions[0].start));
  const planets = $derived(
    getVisibleObjects(night)
      .filter(({ object }) => object.type === "Planet")
      .map(({ object }) => object.name),
  );
  const getSession = (id: string) => night.sessions.find((session) => session.id === id)!;
  const formatSession = ({ start, end }: Session) => `${formatClock(start)} to ${formatClock(end)}`;
  const list = new Intl.ListFormat("en-GB");
</script>

{#snippet moonDescription()}
  <Inline gap="sm"
    ><MoonPhase {...moon} />{getPhaseName(moon.phase)}, {Math.round(moon.illumination * 100)}% lit</Inline
  >
{/snippet}

{#snippet weather()}
  {#if forecast === "loading"}
    <Skeleton width="12rem" />
  {:else if forecast === "failed"}
    Not available
  {:else if forecast[night.date]}
    {@const day = forecast[night.date]}
    {@const { tone, label } = describeSky(day)}
    <StatusIndicator {tone}>{label}</StatusIndicator>
    <Text as="span" size="sm" tone="muted"
      >{day.clouds}% clouds, {day.temperature} °C, wind {day.wind} km/h</Text
    >
  {:else}
    <Text as="span" tone="muted">The forecast starts {FORECAST_DAYS - 1} days before the night</Text>
  {/if}
{/snippet}

{#snippet places({ id }: ListItem)}
  {@const session = getSession(id)}
  {@const free = bookings.getFree(session)}
  <Meter
    label={formatSession(session)}
    value={PLACES - free}
    max={PLACES}
    valueLabel={free ? `${free} of ${PLACES} places free` : "Full"}
  />
{/snippet}

{#snippet booking({ id }: ListItem)}
  {@const session = getSession(id)}
  {#if bookings.getFree(session)}
    <Button
      variant="secondary"
      size="sm"
      aria-label={`Book ${formatDate(night.date)}, ${formatSession(session)}`}
      onclick={() => onbook(session)}>Book</Button
    >
  {:else}
    <Badge>Full</Badge>
  {/if}
{/snippet}

<section aria-labelledby="night-title" aria-live="polite">
  <Stack>
    <div class="title"><Heading level={3} size="md" id="night-title">{formatDate(night.date)}</Heading></div>
    {#if forecast === "failed"}
      <Alert tone="warning" title="The forecast did not load">
        <Button variant="secondary" size="sm" onclick={onretry}>Try again</Button>
      </Alert>
    {/if}
    <DescriptionList
      layout="side-by-side"
      termWidth="6rem"
      divided
      items={[
        { term: "Sunset", description: formatClock(night.sunset) },
        { term: "Dark", description: `${formatClock(night.dark.start)} to ${formatClock(night.dark.end)}` },
        { term: "Moon", description: moonDescription },
        { term: "Planets", description: planets.length ? list.format(planets) : "None in the dark hours" },
        { term: "Weather", description: weather },
      ]}
    />
    <List
      variant="plain"
      items={night.sessions.map(({ id }) => ({ id, title: places, trailing: booking }))}
    />
  </Stack>
</section>

<style>
  /* The same height as the title of the calendar with its buttons. */
  .title {
    display: flex;
    min-block-size: var(--cf-control-height-sm);
    align-items: center;
  }
</style>
