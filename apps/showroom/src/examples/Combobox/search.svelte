<script lang="ts">
  import { Combobox } from "@cofob/design-system-svelte";

  const cities = ["Tallinn", "Tampere", "Tartu", "Turku"].map((label) => ({ value: label, label }));

  async function findCities(query: string) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    return cities.filter((city) => city.label.toLowerCase().includes(query.toLowerCase()));
  }
</script>

<Combobox label="City" placeholder="Type the name of a city" loadOptions={findCities} />
