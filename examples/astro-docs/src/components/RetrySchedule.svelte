<script lang="ts">
  import { CodeBlock, Grid, Slider, Stack, Text } from "@cofob/design-system-svelte";

  const WIDTH = 640;
  const PADDING = 24;

  let count = $state(3);
  let delay = $state(1);

  /** Seconds between the first attempt and each attempt. */
  const times = $derived(Array.from({ length: count + 1 }, (_, index) => delay * (2 ** index - 1)));
  const total = $derived(times.at(-1) || 1);
  const x = (time: number) => PADDING + (time / total) * (WIDTH - 2 * PADDING);

  function format(seconds: number) {
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    return [minutes > 0 && `${minutes} min`, (rest > 0 || minutes === 0) && `${rest} s`]
      .filter(Boolean)
      .join(" ");
  }
</script>

<Stack gap="md">
  <Grid columns={2} minColumnWidth="14rem">
    <Slider label="retries.count" min={0} max={8} bind:value={count} />
    <Slider label="retries.delay" min={1} max={30} bind:value={delay} />
  </Grid>
  <svg class="docs-schedule" viewBox="0 0 {WIDTH} 48" aria-hidden="true">
    <line x1={PADDING} x2={WIDTH - PADDING} y1="24" y2="24" />
    {#each times as time, index (index)}
      <circle cx={x(time)} cy="24" r="7" data-first={index === 0 || undefined} />
    {/each}
  </svg>
  <Text role="status">
    Attempts after {times.map(format).join(", ")}.
  </Text>
  <CodeBlock language="json" code={JSON.stringify({ retries: { count, delay } }, null, 2)} />
</Stack>
