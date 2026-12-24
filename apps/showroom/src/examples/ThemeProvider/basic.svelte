<script lang="ts">
  import { Inline, Text, ThemeProvider, ThemeToggle } from "@cofob/design-system-svelte";
</script>

<ThemeProvider defaultPreference="system">
  <Inline gap="md" justify="between">
    <Text as="span">Appearance</Text>
    <ThemeToggle />
  </Inline>
</ThemeProvider>
