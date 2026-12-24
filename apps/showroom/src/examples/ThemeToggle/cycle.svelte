<script lang="ts">
  import { ThemeProvider, ThemeToggle } from "@cofob/design-system-svelte";
</script>

<ThemeProvider>
  <ThemeToggle cycle={["light", "dark"]} />
</ThemeProvider>
