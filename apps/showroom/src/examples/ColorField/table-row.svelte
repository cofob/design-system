<script lang="ts">
  import { ColorField, Table } from "@cofob/design-system-svelte";
</script>

<Table label="Series" minWidth="18rem">
  <thead>
    <tr>
      <th scope="col">Series</th>
      <th scope="col">Color</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Visitors</th>
      <td>
        <ColorField
          aria-label="Visitors"
          pickerLabel="Choose a color"
          containerClass="series-color"
          size="sm"
          defaultValue="#0284c7"
        />
      </td>
    </tr>
  </tbody>
</Table>
