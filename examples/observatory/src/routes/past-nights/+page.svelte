<script lang="ts">
  import {
    Container,
    FormatNumber,
    Grid,
    Heading,
    Section,
    Stack,
    Stat,
    Timeline,
  } from "@cofob/design-system-svelte";
  import Gallery from "$lib/past/Gallery.svelte";

  const seasons = [
    { label: "Planned nights, season 2025/26", value: 118 },
    { label: "Nights that took place", value: 67 },
    { label: "Visitors", value: 2874 },
    { label: "Clearest month", value: "March" },
  ];

  const nights = [
    {
      id: "eclipse-moon",
      dateTime: "2026-08-28",
      time: "28 August 2026",
      title: "Partial eclipse of the Moon",
      body: "The Moon was 93% in the shadow at 05:13, low in the southwest. 31 visitors stayed until sunrise.",
    },
    {
      id: "perseids",
      dateTime: "2026-08-12",
      time: "12 August 2026",
      title: "Partial eclipse of the Sun and Perseids",
      body: "The Moon covered 90% of the Sun at 19:13. We used two telescopes with filters. After midnight the visitors counted 212 meteors in three hours, because the sky had no moonlight.",
    },
    {
      id: "conjunction",
      dateTime: "2026-06-17",
      time: "17 June 2026",
      title: "Moon near Venus and Jupiter",
      body: "This was a short evening outside of the season on the south terrace. The guides showed the crescent of the Moon with the binoculars.",
    },
    {
      id: "jupiter",
      dateTime: "2026-01-10",
      time: "10 January 2026",
      title: "Jupiter at its nearest",
      body: "Jupiter was at its brightest, 57° above the horizon at midnight. All 48 places were booked.",
    },
    {
      id: "geminids",
      dateTime: "2025-12-13",
      time: "13 December 2025",
      title: "Geminids at −6 °C",
      body: "The first group saw nothing but clouds. From 23:00 the sky was clear, and the camera on the roof recorded 164 meteors until 04:00.",
    },
    {
      id: "saturn",
      dateTime: "2025-09-20",
      time: "20 September 2025",
      title: "Saturn with thin rings",
      body: "The rings were almost edge-on. In the refractor they looked like a line, and four moons were next to it.",
    },
    {
      id: "eclipse-2025",
      dateTime: "2025-09-07",
      time: "7 September 2025",
      title: "Total eclipse of the Moon",
      body: "The Moon rose dark red at 19:47, already in the shadow of the Earth. The total part ended five minutes later.",
    },
    {
      id: "refractor",
      dateTime: "2025-05-03",
      time: "3 May 2025",
      title: "New lens in the refractor",
      body: "The old lens had a scratch from 1998. The new one was cut in seven weeks. The first object was the double star Izar.",
    },
  ];
</script>

<svelte:head>
  <title>Past nights — Stang Fell Observatory</title>
  <meta name="description" content="Pictures and reports of past observing nights." />
</svelte:head>

<Container>
  <Section spacing="lg">
    <Stack gap="lg">
      <Heading level={1}>Past nights</Heading>
      <Gallery />
    </Stack>
  </Section>
  <Section spacing="lg">
    <Grid columns={4} minColumnWidth="12rem" gap="lg">
      {#each seasons as { label, value } (label)}
        {#snippet number()}{#if typeof value === "number"}<FormatNumber
              {value}
            />{:else}{value}{/if}{/snippet}
        <Stat {label} value={number} />
      {/each}
    </Grid>
  </Section>
  <Section title="Reports" layout="side-by-side" spacing="lg">
    <Timeline items={nights} />
  </Section>
</Container>
