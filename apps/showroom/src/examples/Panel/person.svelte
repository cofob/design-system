<script lang="ts">
  import { Avatar, Panel } from "@cofob/design-system-svelte";
</script>

<div style="block-size: 10rem">
  <Panel title="Ada Reyes" description="Online">
    {#snippet leading()}<Avatar name="Ada Reyes" alt="" size="sm" />{/snippet}
    The next meeting is on Monday.
  </Panel>
</div>
