<script lang="ts">
  import { resolve } from "$app/paths";
  import { Button, Container, Heading, Split, Stack, Text } from "@cofob/design-system-svelte";
  import { formatClock, formatDate } from "../sky/time";
  import ObjectPanel from "./ObjectPanel.svelte";
  import { getSky } from "./sky.svelte";
  import SkyMap from "./SkyMap.svelte";
  import SkyText from "./SkyText.svelte";
  import TimeControls from "./TimeControls.svelte";
  import ViewControls from "./ViewControls.svelte";

  const sky = getSky();
  const label = $derived(
    sky.now
      ? `Map of the sky above the observatory on ${formatDate(sky.date)} at ${formatClock(sky.time)}`
      : "Map of the sky above the observatory",
  );
</script>

{#snippet introduction()}
  <Stack>
    <Heading level={1} id="page-title" size="xl">Stang Fell Observatory</Heading>
    <Text>
      Public observing nights in the North Pennines on Thursdays, Fridays, and Saturdays. A night has two
      groups of 24 persons, four telescopes, and three guides. It costs £12.
    </Text>
    <div><Button href={resolve("/#nights")}>Book a night</Button></div>
  </Stack>
{/snippet}

<section class="sky" data-red={sky.red || undefined} aria-labelledby="page-title">
  <div class="sky__map" id="map">
    <SkyMap {label} />
    {#if sky.selected}
      <div class="sky__panel"><ObjectPanel /></div>
    {/if}
  </div>
  <Container class="sky__ground">
    <Stack gap="lg">
      <Split side={introduction} sideWidth="min(28rem, 40%)" gap="xl">
        <Stack>
          <TimeControls />
          <ViewControls />
        </Stack>
      </Split>
      <SkyText />
    </Stack>
  </Container>
</section>

<style>
  .sky {
    background: var(--cf-color-canvas);
    color: var(--cf-color-text);
  }

  /* Before the scripts run, the sky is a night without stars. */
  .sky__map {
    position: relative;
    overflow: clip;
    block-size: clamp(17rem, 100svh - 23rem, 78rem);
    background: linear-gradient(rgb(7 10 24), rgb(20 29 53) 88%, var(--cf-color-canvas) 88%);
  }

  .sky__panel {
    position: absolute;
    overflow: hidden;
    border: 1px solid var(--cf-color-border);
    border-radius: var(--cf-radius-lg);
    inline-size: 20rem;
    inset-block-start: var(--cf-space-4);
    inset-inline-end: max(var(--cf-space-4), (100% - var(--cf-content-default)) / 2);
  }

  .sky :global(.sky__ground) {
    padding-block: var(--cf-space-4) var(--cf-space-6);
  }

  /* Red light. The tokens change only here, so all components in the section follow. */
  .sky[data-red] {
    --cf-color-canvas: #140302;
    --cf-color-surface: #1c0504;
    --cf-color-surface-raised: #1c0504;
    --cf-color-surface-muted: #2a0907;
    --cf-color-border: #4d1610;
    --cf-color-border-strong: #8a2d22;
    --cf-color-text: #ff7a66;
    --cf-color-text-strong: #ff8f7d;
    --cf-color-text-muted: #ec6552;
    --cf-color-text-subtle: #d95a48;
    --cf-color-accent: #ff6b55;
    --cf-color-accent-hover: #ff8672;
    --cf-color-accent-active: #ff9c8a;
    --cf-color-accent-contrast: #140302;
    --cf-color-accent-soft: #3a0f0a;
    --cf-color-accent-soft-hover: #4a150e;
    --cf-color-focus: #ff8f7d;
    --cf-color-table-header: #2a0907;
    --cf-color-table-header-text: #ff8f7d;
  }

  @media (width < 64rem) {
    .sky__map {
      block-size: clamp(15rem, 52svh, 40rem);
    }
  }

  @media (width < 48rem) {
    .sky__panel {
      position: static;
      border-width: 0 0 1px;
      border-radius: 0;
      inline-size: auto;
    }

    /* The panel is below the map, where it does not cover it. */
    .sky__map:has(.sky__panel) {
      display: grid;
      block-size: auto;
      grid-template-rows: clamp(15rem, 52svh, 40rem) auto;
    }
  }
</style>
