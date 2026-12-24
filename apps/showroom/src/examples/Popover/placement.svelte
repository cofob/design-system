<script lang="ts">
  import { Inline, Popover } from "@cofob/design-system-svelte";
</script>

<Inline gap="sm">
  <Popover label="Top" placement="top">Above the button</Popover>
  <Popover label="Right" placement="right">After the button</Popover>
  <Popover label="Bottom" placement="bottom">Below the button</Popover>
  <Popover label="Left" placement="left">Before the button</Popover>
</Inline>
