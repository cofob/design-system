<script lang="ts">
  import { Sparkline } from "@cofob/design-system-svelte";

  const temperature = [18, 19, 21, null, null, 24, null, 23, 22, 20];
</script>

<Sparkline values={temperature} label="Temperature: 18 to 24 °C, with missing values" />
