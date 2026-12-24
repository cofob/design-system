<script lang="ts">
  import { DropdownMenu, IconButton, Table } from "@cofob/design-system-svelte";
  import { Ellipsis } from "@lucide/svelte";

  const files = ["report.pdf", "budget.csv"];
  const actions = [
    { id: "download", label: "Download" },
    { id: "rename", label: "Rename" },
  ];
</script>

<Table label="Files" minWidth="20rem">
  <thead>
    <tr>
      <th scope="col">File</th>
      <th scope="col">Actions</th>
    </tr>
  </thead>
  <tbody>
    {#each files as file (file)}
      <tr>
        <td>{file}</td>
        <td>
          <DropdownMenu label={`Actions for ${file}`} items={actions} placement="left">
            {#snippet trigger({ toggle, expanded, controls, id, onkeydown })}
              <IconButton
                {id}
                label={`Actions for ${file}`}
                aria-haspopup="menu"
                aria-controls={controls}
                aria-expanded={expanded}
                onclick={toggle}
                {onkeydown}
              >
                <Ellipsis aria-hidden="true" />
              </IconButton>
            {/snippet}
          </DropdownMenu>
        </td>
      </tr>
    {/each}
  </tbody>
</Table>
