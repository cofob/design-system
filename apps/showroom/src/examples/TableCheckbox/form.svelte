<script lang="ts">
  import { Button, Stack, Table, TableCheckbox, TableSelection, Text } from "@cofob/design-system-svelte";

  const backups = ["Monday", "Tuesday"];

  let submitted = $state("");

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault();
    submitted = new FormData(event.currentTarget).getAll("backup").join(", ");
  }
</script>

<form onsubmit={submit}>
  <Stack gap="sm" align="start">
    <TableSelection rows={backups} defaultValue={["Monday"]}>
      <Table label="Backups" minWidth="16rem">
        <thead>
          <tr>
            <th scope="col"><TableCheckbox label="Select all backups" /></th>
            <th scope="col">Name</th>
          </tr>
        </thead>
        <tbody>
          {#each backups as backup (backup)}
            <tr
              ><td><TableCheckbox name="backup" value={backup} label={`Select ${backup}`} /></td><th
                scope="row">{backup}</th
              ></tr
            >
          {/each}
        </tbody>
      </Table>
    </TableSelection>
    <Button type="submit">Download</Button>
    <Text role="status">{submitted}</Text>
  </Stack>
</form>
