import { Table, type TableProps } from "@cofob/design-system-react";

/** The table of this application. */
export function DataTable(props: TableProps) {
  return <Table headerTone="muted" striped={false} {...props} />;
}
