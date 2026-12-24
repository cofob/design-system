<script lang="ts">
  import { moveBoardItems } from "@cofob/design-system-css";
  import { Board, Text } from "@cofob/design-system-svelte";

  let columns = $state.raw([
    {
      id: "review",
      label: "Review",
      items: [
        { id: "42", label: "Dark theme", href: "#issue-42", person: "Mira", date: "Due on Monday" },
        { id: "57", label: "Faster search", href: "#issue-57", person: "Noor", date: "Due on Friday" },
      ],
    },
    {
      id: "released",
      label: "Released",
      items: [{ id: "38", label: "Offline mode", href: "#issue-38", person: "Tariq", date: "Since May" }],
    },
  ]);
</script>

<Board headingLevel={3} {columns} onMove={(move) => (columns = moveBoardItems(columns, move))}>
  {#snippet children(issue)}
    <Text size="sm" tone="muted">{issue.person}, {issue.date}</Text>
  {/snippet}
</Board>
