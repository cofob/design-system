<script lang="ts" module>
  import type { Component } from "svelte";

  const modules = import.meta.glob<Component>("../examples/*/*.svelte", { eager: true, import: "default" });
</script>

<script lang="ts">
  let { example }: { example: string } = $props();

  const Example = $derived(modules[`../examples/${example}.svelte`]);
</script>

<Example />
