<script lang="ts">
  import { Button, Inline, ThemeProvider, ThemeToggle } from "@cofob/design-system-svelte";
  import type { ThemePreference } from "@cofob/design-system-svelte";

  let preference = $state<ThemePreference>("system");
</script>

<ThemeProvider {preference} onPreferenceChange={(next) => (preference = next)}>
  <Inline gap="sm">
    <ThemeToggle />
    <Button variant="secondary" onclick={() => (preference = "system")}>Reset theme</Button>
  </Inline>
</ThemeProvider>
