import { Table } from "@cofob/design-system-react";

const packages = [
  { name: "CSS", size: "18 KB" },
  { name: "React", size: "24 KB" },
  { name: "Svelte", size: "21 KB" },
];

export function TableExample() {
  return (
    <Table label="Package sizes">
      <thead>
        <tr>
          <th scope="col">Package</th>
          <th scope="col">Size</th>
        </tr>
      </thead>
      <tbody>
        {packages.map((item) => (
          <tr key={item.name}>
            <th scope="row">{item.name}</th>
            <td>{item.size}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
