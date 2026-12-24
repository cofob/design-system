<script lang="ts">
  import { Move, RotateCw } from "@lucide/svelte";
  import { ToggleGroup } from "@cofob/design-system-svelte";
</script>

{#snippet move()}<Move />{/snippet}
{#snippet rotate()}<RotateCw />{/snippet}

<ToggleGroup
  label="Tool"
  iconOnly
  tooltip="bottom"
  defaultValue={["move"]}
  items={[
    { value: "move", label: "Move", icon: move, shortcut: "W" },
    { value: "rotate", label: "Rotate", icon: rotate, shortcut: "E" },
  ]}
/>
