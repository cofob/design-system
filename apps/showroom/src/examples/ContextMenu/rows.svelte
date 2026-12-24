<script lang="ts">
  import { ContextMenu, Link, Stack, Table, Text } from "@cofob/design-system-svelte";

  const files = [
    { name: "report.pdf", locked: false },
    { name: "budget.csv", locked: true },
  ];
  let file = $state(files[0]!);
  let status = $state("Nothing selected");
</script>

<Stack gap="sm">
  <Text>{status}</Text>
  <ContextMenu
    label={`Actions for ${file.name}`}
    items={[
      { id: "download", label: `Download ${file.name}` },
      { id: "delete", label: "Delete", destructive: true, disabled: file.locked },
    ]}
    onSelect={(item) => (status = `${item.id}: ${file.name}`)}
  >
    <Table label="Files">
      <tbody>
        {#each files as entry (entry.name)}
          <tr oncontextmenu={() => (file = entry)}>
            <td><Link href={`#${entry.name}`}>{entry.name}</Link></td>
            <td>{entry.locked ? "Locked" : ""}</td>
          </tr>
        {/each}
      </tbody>
    </Table>
  </ContextMenu>
</Stack>
