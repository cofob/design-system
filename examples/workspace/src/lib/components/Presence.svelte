<script lang="ts">
  import { StatusIndicator } from "@cofob/design-system-svelte";
  import type { Presence } from "$lib/types";

  let { presence }: { presence: Presence } = $props();

  const states = {
    online: { tone: "success", label: "Online" },
    away: { tone: "warning", label: "Away" },
    offline: { tone: "neutral", label: "Offline" },
  } as const;
</script>

<StatusIndicator tone={states[presence].tone}>{states[presence].label}</StatusIndicator>
