<script lang="ts">
  import { moveBoardItems } from "@cofob/design-system-css";
  import { Board, type BoardColumn } from "@cofob/design-system-svelte";

  let columns = $state.raw<BoardColumn[]>([
    {
      id: "open",
      label: "Open",
      items: [
        { id: "tent", label: "Buy a tent" },
        { id: "map", label: "Print the map" },
      ],
    },
    { id: "active", label: "In progress", items: [{ id: "train", label: "Book the train" }] },
    { id: "done", label: "Done", items: [] },
  ]);
</script>

<Board {columns} empty="No tasks" onMove={(move) => (columns = moveBoardItems(columns, move))}>
  {#snippet children(task)}{task.label}{/snippet}
</Board>
