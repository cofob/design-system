<script lang="ts">
  import { Table } from "@cofob/design-system-svelte";
  import type { Snippet } from "svelte";

  let { label, children }: { label: string; children: Snippet } = $props();
</script>

<Table {label} minWidth="16rem">{@render children()}</Table>
