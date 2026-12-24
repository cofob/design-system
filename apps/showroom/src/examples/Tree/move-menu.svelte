<script lang="ts">
  import { findTreeMove, moveTreeItems, type TreeDirection } from "@cofob/design-system-css";
  import { DropdownMenu, Stack, Tree, type TreeItem, type TreeMove } from "@cofob/design-system-svelte";

  let items = $state.raw<TreeItem[]>([
    {
      id: "album",
      label: "Album",
      children: [
        { id: "intro", label: "Intro" },
        { id: "song", label: "Song" },
      ],
    },
    { id: "bonus", label: "Bonus" },
  ]);
  let value = $state.raw<readonly string[]>(["song"]);

  function handleMove(move: TreeMove | null) {
    if (move) items = moveTreeItems(items, move);
  }
</script>

<Stack gap="sm" align="start">
  <DropdownMenu
    label="Move"
    items={[
      { id: "up", label: "Move up" },
      { id: "down", label: "Move down" },
      { id: "in", label: "Move into the item above" },
      { id: "out", label: "Move out" },
    ]}
    onSelect={({ id }) => handleMove(findTreeMove(items, value, id as TreeDirection))}
  />
  <Tree label="Tracks" {items} defaultExpanded={["album"]} bind:value onMove={handleMove} />
</Stack>
