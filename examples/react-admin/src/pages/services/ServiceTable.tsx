import {
  Highlight,
  Link,
  Sparkline,
  TableCheckbox,
  TableEmpty,
  TableSkeleton,
  TableSortHeader,
  Text,
} from "@cofob/design-system-react";
import type { ReactNode } from "react";
import { DataTable } from "../../components/DataTable";
import { Ago, Num } from "../../components/format";
import { ServiceMenu } from "../../components/ServiceMenu";
import { ServiceStatus } from "../../components/ServiceStatus";
import { requestsPerDay } from "../../components/traffic";
import { href } from "../../router";
import { serviceColumns, type ServiceColumn } from "../../store/settings";
import { useSettings } from "../../store/store";
import type { Service } from "../../types";
import { PAGE_SIZE, readSort, writeSort } from "./filter";

interface ServiceTableProps {
  /** Undefined while the services load. */
  services: Service[] | undefined;
  query: Readonly<Record<string, string | undefined>>;
  /** The service that shows beside the table. Without it, a name opens the page of the service. */
  preview: string | undefined;
  onSort: (sort: string | undefined) => void;
  empty: ReactNode;
}

const numeric: ServiceColumn[] = ["requests", "latency"];

const cells: Record<ServiceColumn, (service: Service) => ReactNode> = {
  type: ({ type }) => type,
  region: ({ region }) => region,
  requests: (service) => <Num value={requestsPerDay(service)} />,
  traffic: ({ id, hours }) => (
    <Sparkline
      className="sparkline-cell"
      values={hours.slice(-24).map(({ requests }) => requests)}
      label={`Requests of ${id} in the last 24 hours`}
    />
  ),
  latency: ({ latency }) => (
    <>
      <Num value={latency} /> ms
    </>
  ),
  deployed: ({ version, deployedAt }) => (version ? <Ago value={deployedAt} /> : "never"),
};

export function ServiceTable({ services, query, preview, onSort, empty }: ServiceTableProps) {
  const { serviceColumns: visible } = useSettings();
  const columnCount = visible.length + 4;

  return (
    <DataTable
      label="Services"
      minWidth={`${28 + visible.length * 7}rem`}
      sort={readSort(query)}
      onSortChange={(sort) => onSort(writeSort(sort))}
    >
      <thead>
        <tr>
          <th scope="col">
            <TableCheckbox label="Select all services on this page" />
          </th>
          <TableSortHeader column="name">Name</TableSortHeader>
          <TableSortHeader column="status">Status</TableSortHeader>
          {visible.map((column) =>
            column === "traffic" ? (
              <th key={column} scope="col">
                {serviceColumns[column]}
              </th>
            ) : (
              <TableSortHeader
                key={column}
                column={column}
                data-numeric={numeric.includes(column) || undefined}
              >
                {serviceColumns[column]}
              </TableSortHeader>
            ),
          )}
          <th scope="col">Actions</th>
        </tr>
      </thead>
      {!services ? (
        <TableSkeleton columns={columnCount} rows={PAGE_SIZE} label="Loading services" />
      ) : services.length === 0 ? (
        <TableEmpty columns={columnCount}>{empty}</TableEmpty>
      ) : (
        <tbody>
          {services.map((service) => (
            <tr key={service.id} aria-current={service.id === preview || undefined}>
              <td>
                <TableCheckbox value={service.id} label={`Select ${service.id}`} />
              </td>
              <th scope="row">
                <Link
                  href={href(
                    preview
                      ? `/services?${new URLSearchParams({ ...query, preview: service.id })}`
                      : `/services/${service.id}`,
                  )}
                  aria-current={service.id === preview || undefined}
                >
                  <Highlight text={service.id} query={query.q} />
                </Link>
                <Text size="sm" tone="muted">
                  <Highlight text={service.description} query={query.q} />
                </Text>
              </th>
              <td>
                <ServiceStatus service={service} />
              </td>
              {visible.map((column) => (
                <td
                  key={column}
                  data-controls={column === "traffic" || undefined}
                  data-numeric={numeric.includes(column) || undefined}
                >
                  {cells[column](service)}
                </td>
              ))}
              <td data-controls>
                <ServiceMenu service={service} />
              </td>
            </tr>
          ))}
        </tbody>
      )}
    </DataTable>
  );
}
