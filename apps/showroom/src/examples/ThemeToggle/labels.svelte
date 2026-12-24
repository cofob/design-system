<script lang="ts">
  import { ThemeProvider, ThemeToggle } from "@cofob/design-system-svelte";
</script>

<ThemeProvider>
  <ThemeToggle labels={{ system: "System", light: "Light", dark: "Dark" }} />
</ThemeProvider>
