<script lang="ts">
  import {
    Accordion,
    Container,
    DescriptionList,
    Heading,
    List,
    Section,
    Split,
    Stack,
    Tabs,
    Text,
  } from "@cofob/design-system-svelte";
  import Instruments from "$lib/visit/Instruments.svelte";
  import RouteMap from "$lib/visit/RouteMap.svelte";

  let route = $state("car");

  const ways = [
    {
      id: "car",
      label: "Car",
      items: [
        { term: "From", description: "A66, exit Hardale, then 5 km" },
        { term: "Time", description: "12 minutes from the A66" },
        { term: "Parking", description: "30 places, free, 90 m below the dome" },
        { term: "Light", description: "Use only the parking lights after the gate" },
      ],
    },
    {
      id: "bus",
      label: "Bus",
      items: [
        { term: "Line", description: "Bus 74 from the railway station in Barton" },
        { term: "To", description: "18:05 and 20:35, 26 minutes to Fell Gate" },
        { term: "Back", description: "21:20 and 23:50" },
        {
          term: "On foot",
          description: "1.4 km uphill from the stop, 25 minutes, with a red light on each post",
        },
      ],
    },
    {
      id: "bike",
      label: "Bicycle",
      items: [
        { term: "Route", description: "Cycle route 68, then the road to Fell Gate" },
        { term: "Climb", description: "190 m in the last 6 km" },
        { term: "Stands", description: "20, with a roof, next to the dome" },
        { term: "Charging", description: "4 sockets for e-bikes" },
      ],
    },
  ];

  const rules = [
    {
      id: "light",
      title: "No white light",
      description:
        "The eyes need 20 minutes to get used to the dark. Cover the screen of your phone, or borrow a red torch.",
    },
    {
      id: "clothes",
      title: "Warm clothes",
      description: "The dome has no heating. In winter it is as cold as outside, often −4 °C with wind.",
    },
    {
      id: "touch",
      title: "Do not hold the telescope",
      description: "Look into the eyepiece without touching it. The guide moves the telescope.",
    },
    {
      id: "children",
      title: "Children",
      description: "From 6 years with an adult. The second group ends at 23:30.",
    },
    {
      id: "dogs",
      title: "No dogs",
      description: "Assistance dogs are welcome. Tell us in the notes of the booking.",
    },
    {
      id: "photos",
      title: "Photos",
      description: "You can hold your phone at the eyepiece of the refractor in the last 15 minutes.",
    },
  ];

  const questions = [
    {
      id: "clouds",
      heading: "What happens if it is cloudy?",
      content:
        "We decide at 16:00 and send an email. You can move the booking to another night or cancel it. If only a part of the sky is cloudy, the night takes place.",
    },
    {
      id: "moon",
      heading: "Is a night with a full moon a bad night?",
      content:
        "It depends on what you want to see. The Moon makes galaxies and nebulae weak. For the Moon itself, the days around the first quarter are the best, because the shadows are long.",
    },
    {
      id: "wheelchair",
      heading: "Can I come with a wheelchair?",
      content:
        "Yes. The path from the car park has a slope of 5%. The Cassegrain on the terrace has an eyepiece at a height of 1.1 m, and the picture of the refractor is on a screen in the lower room.",
    },
    {
      id: "own",
      heading: "Can I bring my own telescope?",
      content:
        "Yes. There are six places with electricity on the south terrace. Write the size in the notes of the booking.",
    },
    {
      id: "groups",
      heading: "Do you have nights for schools?",
      content:
        "Yes, on Tuesdays from October to March for up to 32 pupils. It costs £90. Send an email at least four weeks before.",
    },
  ];
</script>

<svelte:head>
  <title>Visit — Stang Fell Observatory</title>
  <meta name="description" content="How to get to the observatory, the rules, and the instruments." />
</svelte:head>

{#snippet directions()}
  <Stack>
    <Heading level={2} size="lg">How to get there</Heading>
    <Tabs label="Ways" tabs={ways.map(({ id, label }) => ({ id, label }))} bind:value={route}>
      {#snippet children(tab)}
        <DescriptionList
          layout="side-by-side"
          termWidth="5.5rem"
          items={ways.find(({ id }) => id === tab.id)!.items}
        />
      {/snippet}
    </Tabs>
    <Text size="sm" tone="muted"
      >The gate opens 30 minutes before each group and closes when the group starts.</Text
    >
  </Stack>
{/snippet}

<Container>
  <Section spacing="lg">
    <Stack gap="lg">
      <Heading level={1}>Visit</Heading>
      <Split sidePosition="end" sideWidth="40%" side={directions}>
        <RouteMap {route} />
      </Split>
    </Stack>
  </Section>
  <Instruments />
  <Section title="Rules" layout="side-by-side" spacing="lg">
    <List items={rules} />
  </Section>
  <Section title="Questions" layout="side-by-side" spacing="lg">
    <Accordion items={questions} multiple style="max-inline-size: 48rem" />
  </Section>
</Container>
