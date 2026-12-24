<script lang="ts">
  import { IconButton } from "@cofob/design-system-svelte";
  import { Pin } from "@lucide/svelte";

  let pinned = $state(false);
</script>

<IconButton
  label="Pin note"
  variant={pinned ? "primary" : "secondary"}
  aria-pressed={pinned}
  onclick={() => (pinned = !pinned)}><Pin aria-hidden="true" /></IconButton
>
