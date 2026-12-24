<script lang="ts" module>
  import { ThemeProvider, ToastProvider } from "@cofob/design-system-svelte";
  import type { Component } from "svelte";

  const modules = import.meta.glob<Component>("../templates/*.svelte", { eager: true, import: "default" });
</script>

<script lang="ts">
  let { template }: { template: string } = $props();

  const Page = $derived(modules[`../templates/${template}.svelte`]);
</script>

<ThemeProvider>
  <ToastProvider>
    <Page />
  </ToastProvider>
</ThemeProvider>
