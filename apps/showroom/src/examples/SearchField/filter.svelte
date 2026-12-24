<script lang="ts">
  import { SearchField, Stack } from "@cofob/design-system-svelte";

  let query = $state("");
  const cities = $derived(
    ["Belgrade", "Berlin", "Lisbon"].filter((city) => city.toLowerCase().includes(query.toLowerCase())),
  );
</script>

<Stack gap="sm">
  <SearchField label="Filter cities" name="filter" value={query} onValueChange={(value) => (query = value)} />
  <ul>
    {#each cities as city (city)}<li>{city}</li>{/each}
  </ul>
</Stack>
