<script lang="ts">
  import { formatShortcut, isApplePlatform } from "@cofob/design-system-css";
  import { onMount } from "svelte";

  let { shortcut, class: className }: { shortcut: string; class: string } = $props();

  // The server and the first client render have the keys of other platforms.
  let apple = $state(false);
  onMount(() => {
    apple = isApplePlatform();
  });
</script>

<kbd class={className}>{formatShortcut(shortcut, apple)}</kbd>
