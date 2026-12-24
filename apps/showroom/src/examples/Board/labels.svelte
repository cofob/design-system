<script lang="ts">
  import { moveBoardItems } from "@cofob/design-system-css";
  import { Board, type BoardColumn } from "@cofob/design-system-svelte";

  let columns = $state.raw<BoardColumn[]>([
    { id: "offen", label: "Offen", items: [{ id: "brot", label: "Brot kaufen" }] },
    { id: "fertig", label: "Fertig", items: [] },
  ]);
</script>

<Board
  {columns}
  empty="Keine Aufgaben"
  labels={{
    move: (label) => `${label} verschieben`,
    up: "Nach oben",
    down: "Nach unten",
    to: (column) => `Nach ${column}`,
    moved: (label, column, position, count) => `${label}: ${column}, ${position} von ${count}`,
  }}
  onMove={(move) => (columns = moveBoardItems(columns, move))}
>
  {#snippet children(task)}{task.label}{/snippet}
</Board>
