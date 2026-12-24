<script lang="ts">
  import { Button, Table, Text } from "@cofob/design-system-svelte";

  const services = [
    { name: "search", details: "Finds pages by their text" },
    { name: "mail", details: "Sends the invoices" },
  ];
</script>

<Table label="Services" minWidth="20rem">
  <thead>
    <tr><th scope="col">Service</th><th scope="col">Actions</th></tr>
  </thead>
  <tbody>
    {#each services as { name, details } (name)}
      <tr>
        <th scope="row">{name}<Text size="sm" tone="muted">{details}</Text></th>
        <td data-controls>
          <Button size="sm" variant="secondary" aria-label={`Restart ${name}`}>Restart</Button>
        </td>
      </tr>
    {/each}
  </tbody>
</Table>
