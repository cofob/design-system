<script lang="ts">
  import { Inline, Text, ThemeProvider, ThemeToggle } from "@cofob/design-system-svelte";
  import type { ThemePreference } from "@cofob/design-system-svelte";

  let choice = $state<ThemePreference>();
</script>

<ThemeProvider>
  <Inline>
    <ThemeToggle preference={choice} onPreferenceChange={(next) => (choice = next)} />
    <Text as="span">Last choice: {choice ?? "none"}</Text>
  </Inline>
</ThemeProvider>
