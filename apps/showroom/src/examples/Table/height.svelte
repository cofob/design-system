<script lang="ts">
  import { Table } from "@cofob/design-system-svelte";

  const ports = [
    ["SSH", 22],
    ["DNS", 53],
    ["HTTP", 80],
    ["HTTPS", 443],
    ["PostgreSQL", 5432],
    ["Redis", 6379],
    ["Prometheus", 9090],
  ] as const;
</script>

<Table label="Ports" maxHeight="14rem" minWidth="20rem">
  <thead><tr><th scope="col">Service</th><th scope="col" data-numeric>Port</th></tr></thead>
  <tbody>
    {#each ports as [service, port] (port)}
      <tr><th scope="row">{service}</th><td data-numeric>{port}</td></tr>
    {/each}
  </tbody>
</Table>
