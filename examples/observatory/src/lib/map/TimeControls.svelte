<script lang="ts">
  import {
    Button,
    DateField,
    IconButton,
    Inline,
    Popover,
    Skeleton,
    Slider,
    Stack,
    Switch,
    Text,
    TimeField,
  } from "@cofob/design-system-svelte";
  import { Pause, Play } from "@lucide/svelte";
  import { getSunAltitude } from "../sky/sun";
  import { addDays, formatClock, formatDate, fromLocal, MINUTE } from "../sky/time";
  import { getNightGradient, getSky } from "./sky.svelte";

  const sky = getSky();
  const night = $derived(sky.night);
  const minutes = $derived(night ? Math.round((sky.time - night.start) / MINUTE) : 0);

  function describeLight(time: number) {
    const altitude = getSunAltitude(time);
    if (altitude > -0.83) return "Day";
    if (altitude > -12) return "Twilight";
    return altitude > -18 ? "Almost dark" : "Dark";
  }

  function changeClock(clock: string) {
    if (!clock) return;
    // The hours before noon belong to the next date.
    const date = clock < "12:00" ? addDays(sky.date, 1) : sky.date;
    sky.setTime(fromLocal(date, clock));
  }
</script>

<Stack gap="sm">
  <Inline justify="between" gap="sm" style="min-block-size: 2.5rem">
    {#if night}
      <Inline gap="sm" align="baseline">
        <span class="clock">{formatClock(sky.time)}</span>
        <Text as="span" tone="muted">{formatDate(sky.date)}, {describeLight(sky.time).toLowerCase()}</Text>
      </Inline>
      <Inline class="cf-screen-only" gap="sm">
        <Switch label="Red light" size="sm" bind:checked={sky.red} />
        <Button
          variant="ghost"
          size="sm"
          onclick={() => {
            sky.playing = false;
            sky.setTime(Date.now());
          }}>Now</Button
        >
        <Popover label="Date and time">
          {#snippet trigger({ toggle, expanded, controls })}
            <Button
              variant="secondary"
              size="sm"
              onclick={toggle}
              aria-expanded={expanded}
              aria-controls={controls}>Set time</Button
            >
          {/snippet}
          <Stack gap="sm">
            <DateField
              label="Night of"
              value={sky.date}
              min="2000-01-01"
              max="2049-12-31"
              onValueChange={(date) => {
                if (date >= "2000-01-01" && date <= "2049-12-31") sky.setDate(date);
              }}
            />
            <TimeField label="Time" value={formatClock(sky.time)} onValueChange={changeClock} />
          </Stack>
        </Popover>
      </Inline>
    {:else}
      <Skeleton width="16rem" height="2rem" />
    {/if}
  </Inline>
  <Inline class="cf-screen-only" wrap={false}>
    <IconButton
      label={sky.playing ? "Stop" : "Play"}
      variant="secondary"
      disabled={!night}
      onclick={() => (sky.playing = !sky.playing)}
    >
      {#if sky.playing}<Pause />{:else}<Play />{/if}
    </IconButton>
    <div class="slider">
      <Slider
        label="Time from noon to noon"
        showValue={false}
        max={24 * 60 - 5}
        step={5}
        value={minutes}
        disabled={!night}
        formatValue={(value) => (night ? formatClock(night.start + value * MINUTE) : "")}
        onValueChange={(value) => {
          sky.playing = false;
          sky.setTime(night!.start + value * MINUTE);
        }}
      />
      <div class="light" style:background={night && getNightGradient(night.start)}></div>
    </div>
  </Inline>
</Stack>

<style>
  .clock {
    color: var(--cf-color-text-strong);
    font-size: var(--cf-font-size-xl);
    font-variant-numeric: tabular-nums;
    font-weight: var(--cf-font-weight-semibold);
    line-height: 1.2;
  }

  .slider {
    min-inline-size: 0;
    flex: 1;
  }

  .light {
    block-size: 0.5rem;
    border-radius: var(--cf-radius-full);
    margin-block-start: var(--cf-space-1);
  }

  :global([data-red]) .light {
    filter: grayscale(1) sepia(1) hue-rotate(-50deg) saturate(6);
  }
</style>
