import { Button, DropdownMenu } from "@cofob/design-system-react";
import { serviceColumns, type ServiceColumn } from "../../store/settings";
import { updateSettings, useSettings } from "../../store/store";

const columns = Object.keys(serviceColumns) as ServiceColumn[];

/** Shows and hides the columns of the services table. */
export function ColumnMenu() {
  const { serviceColumns: visible } = useSettings();
  return (
    <DropdownMenu
      aria-label="Columns"
      trigger={
        <Button size="sm" variant="secondary">
          Columns
        </Button>
      }
      items={columns.map((id) => ({
        id,
        label: serviceColumns[id],
        type: "checkbox",
        checked: visible.includes(id),
        keepOpen: true,
      }))}
      onSelect={({ id }) =>
        updateSettings({
          serviceColumns: columns.filter((column) => visible.includes(column) !== (column === id)),
        })
      }
    />
  );
}
