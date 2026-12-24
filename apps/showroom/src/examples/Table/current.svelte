<script lang="ts">
  import { Table } from "@cofob/design-system-svelte";

  const services = [
    { name: "search", status: "Running" },
    { name: "mail", status: "Degraded" },
    { name: "images", status: "Running" },
  ];
  const current = "mail";
</script>

<Table label="Services" minWidth="16rem">
  <thead>
    <tr>
      <th scope="col">Service</th>
      <th scope="col">Status</th>
    </tr>
  </thead>
  <tbody>
    {#each services as { name, status } (name)}
      <tr aria-current={name === current || undefined}>
        <th scope="row">{name}</th>
        <td>{status}</td>
      </tr>
    {/each}
  </tbody>
</Table>
