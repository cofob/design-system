import { Sparkline, Table } from "@cofob/design-system-react";

const pages = [
  { name: "Home", views: [20, 24, 22, 30, 36, 41] },
  { name: "Blog", views: [33, 30, 31, 25, 22, 19] },
];

export function SparklineTableExample() {
  return (
    <Table label="Page views" minWidth="0">
      <thead>
        <tr>
          <th scope="col">Page</th>
          <th scope="col">Views</th>
          <th scope="col">This week</th>
        </tr>
      </thead>
      <tbody>
        {pages.map(({ name, views }) => (
          <tr key={name}>
            <th scope="row">{name}</th>
            <td>{views.at(-1)}</td>
            <td>
              <Sparkline
                values={views}
                label={`From ${views[0]} to ${views.at(-1)}`}
                style={{ inlineSize: "6rem" }}
              />
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
