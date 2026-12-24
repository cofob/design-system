<script lang="ts">
  import { Container } from "@cofob/design-system-svelte";
  import NightsSection from "$lib/nights/NightsSection.svelte";
  import SkySection from "$lib/map/SkySection.svelte";
  import VisibleObjects from "$lib/tonight/VisibleObjects.svelte";
</script>

<svelte:head>
  <title>Stang Fell Observatory</title>
  <meta
    name="description"
    content="Public observing nights in the North Pennines on Thursdays, Fridays, and Saturdays."
  />
</svelte:head>

<SkySection />
<Container>
  <NightsSection />
  <VisibleObjects />
</Container>
