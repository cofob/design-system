import type { TableSort } from "@cofob/design-system-react";
import { requestsPerDay } from "../../components/traffic";
import type { Service } from "../../types";

export const PAGE_SIZE = 12;

type Query = Readonly<Record<string, string | undefined>>;

const sortValues: Record<string, (service: Service) => string | number> = {
  name: ({ id }) => id,
  status: ({ status }) => status,
  type: ({ type }) => type,
  region: ({ region }) => region,
  requests: requestsPerDay,
  latency: ({ latency }) => latency,
  deployed: ({ deployedAt }) => deployedAt,
};

/** Reads the order from the address: `sort=name` is ascending, `sort=-name` is descending. */
export function readSort({ sort = "name" }: Query): TableSort {
  const reversed = sort.startsWith("-");
  const column = reversed ? sort.slice(1) : sort;
  return { column, direction: reversed ? "descending" : "ascending" };
}

export const writeSort = ({ column, direction }: TableSort) =>
  direction === "descending" ? `-${column}` : column === "name" ? undefined : column;

/** Applies the filters and the order from the address. */
export function selectServices(services: readonly Service[], query: Query): Service[] {
  const text = (query.q ?? "").trim().toLowerCase();
  const { column, direction } = readSort(query);
  const value = sortValues[column] ?? sortValues.name!;
  const sign = direction === "ascending" ? 1 : -1;
  return services
    .filter(
      (service) =>
        (!query.status || service.status === query.status) &&
        (!query.type || service.type === query.type) &&
        (!query.region || service.region === query.region) &&
        `${service.id} ${service.description}`.toLowerCase().includes(text),
    )
    .sort((a, b) => {
      const [left, right] = [value(a), value(b)];
      const order = left < right ? -1 : left > right ? 1 : 0;
      return sign * order || a.id.localeCompare(b.id);
    });
}
