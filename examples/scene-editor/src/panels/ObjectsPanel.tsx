import {
  Panel,
  SearchField,
  Select,
  Table,
  TableCheckbox,
  TableEmpty,
  TableSelection,
  TableSortHeader,
  type TableSort,
} from "@cofob/design-system-react";
import { useMemo, useState } from "react";
import { placeObjects } from "../scene/animation";
import { tidyVector, translationOf } from "../scene/math";
import { kindLabels } from "../scene/tree";
import { isMesh, type ObjectKind } from "../scene/types";
import { select } from "../store/actions";
import { useEditor } from "../store/store";
import { geometryOf } from "../viewport/geometry";

const columns = [
  ["name", "Name"],
  ["type", "Type"],
  ["material", "Material"],
  ["x", "X"],
  ["y", "Y"],
  ["z", "Z"],
  ["triangles", "Triangles"],
] as const;
type Column = (typeof columns)[number][0];

const collator = new Intl.Collator("en", { numeric: true });

/** All objects with their place in the world, as a table that a person can sort and filter. */
export function ObjectsPanel() {
  const scene = useEditor((state) => state.scene);
  const selection = useEditor((state) => state.selection);
  // The table does not follow the playback, because its rows would jump.
  const frame = useEditor((state) => (state.playing ? 0 : state.frame));
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("");
  const [sort, setSort] = useState<TableSort>({ column: "name", direction: "ascending" });

  const rows = useMemo(() => {
    const placed = placeObjects(scene, frame);
    const materials = new Map(scene.materials.map(({ id, name }) => [id, name]));
    const column = sort.column as Column;
    return scene.objects
      .filter(
        (object) =>
          (!kind || object.kind === kind) && object.name.toLowerCase().includes(query.toLowerCase()),
      )
      .map((object) => {
        const [x, y, z] = tidyVector(translationOf(placed.get(object.id)!.world));
        return {
          id: object.id,
          name: object.name,
          type: kindLabels[object.kind],
          material: materials.get(object.material ?? "") ?? "",
          x,
          y,
          z,
          triangles: isMesh(object.kind) ? geometryOf(object).triangles.length / 3 : 0,
        };
      })
      .sort((a, b) => {
        const [left, right] = [a[column], b[column]];
        const order =
          typeof left === "number" ? left - (right as number) : collator.compare(left, right as string);
        return sort.direction === "ascending" ? order : -order;
      });
  }, [scene, frame, query, kind, sort]);

  const kinds = [...new Set(scene.objects.map((object) => object.kind))];
  return (
    <Panel
      padding="none"
      scrollable={false}
      actions={<span className="panel__count">{rows.length} rows</span>}
      toolbar={
        <>
          <SearchField
            size="sm"
            aria-label="Search in table"
            placeholder="Search by name"
            value={query}
            onValueChange={setQuery}
          />
          <Select
            size="sm"
            aria-label="Type"
            value={kind}
            options={[
              { value: "", label: "All types" },
              ...kinds.map((value: ObjectKind) => ({ value, label: kindLabels[value] })),
            ]}
            onChange={(event) => setKind(event.target.value)}
          />
        </>
      }
    >
      <TableSelection
        className="object-table"
        rows={rows.map(({ id }) => id)}
        value={selection}
        onValueChange={(ids) => select(ids)}
      >
        <Table
          label="Objects"
          headerTone="muted"
          striped={false}
          minWidth="42em"
          maxHeight="100%"
          sort={sort}
          onSortChange={setSort}
        >
          <thead>
            <tr>
              <th scope="col">
                <TableCheckbox label="Select all rows" />
              </th>
              {columns.map(([id, label]) => (
                <TableSortHeader key={id} column={id}>
                  {label}
                </TableSortHeader>
              ))}
            </tr>
          </thead>
          {rows.length === 0 ? (
            <TableEmpty columns={columns.length + 1}>No objects found</TableEmpty>
          ) : (
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <TableCheckbox label={`Select ${row.name}`} value={row.id} />
                  </td>
                  <th scope="row">{row.name}</th>
                  <td>{row.type}</td>
                  <td>{row.material}</td>
                  {(["x", "y", "z"] as const).map((axis) => (
                    <td key={axis}>{row[axis].toFixed(2)}</td>
                  ))}
                  <td>{row.triangles.toLocaleString("en")}</td>
                </tr>
              ))}
            </tbody>
          )}
        </Table>
      </TableSelection>
    </Panel>
  );
}
