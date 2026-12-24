<script lang="ts">
  import { Combobox } from "@cofob/design-system-svelte";

  async function findPeople(): Promise<never> {
    await new Promise((resolve) => setTimeout(resolve, 500));
    throw new Error("Offline");
  }
</script>

<Combobox
  label="Person"
  loadOptions={findPeople}
  labels={{ loading: "Searching", loadError: "Search is offline. Try again later." }}
/>
