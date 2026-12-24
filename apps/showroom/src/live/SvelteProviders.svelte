<!-- The providers that a complete page expects. -->
<script lang="ts">
  import { ThemeProvider, ToastProvider } from "@cofob/design-system-svelte";
  import type { Component } from "svelte";

  let { page: Page }: { page: Component } = $props();
</script>

<ThemeProvider>
  <ToastProvider>
    <Page />
  </ToastProvider>
</ThemeProvider>
