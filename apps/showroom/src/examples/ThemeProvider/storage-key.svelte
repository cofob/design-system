<script lang="ts">
  import { ThemeProvider, ThemeToggle } from "@cofob/design-system-svelte";
</script>

<ThemeProvider storageKey="notes-theme" defaultPreference="dark">
  <ThemeToggle />
</ThemeProvider>
