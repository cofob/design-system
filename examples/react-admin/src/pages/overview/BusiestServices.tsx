import { Link, Sparkline } from "@cofob/design-system-react";
import { DataTable } from "../../components/DataTable";
import { Num, useFormat } from "../../components/format";
import { requestsPerDay, total } from "../../components/traffic";
import { href } from "../../router";
import type { Service } from "../../types";

const COUNT = 8;

export function BusiestServices({ services }: { services: readonly Service[] }) {
  const format = useFormat();
  const busiest = services.toSorted((a, b) => requestsPerDay(b) - requestsPerDay(a)).slice(0, COUNT);
  return (
    <DataTable label="Busiest services" minWidth="36rem">
      <thead>
        <tr>
          <th scope="col">Service</th>
          <th scope="col">Region</th>
          <th scope="col" data-numeric>
            Requests
          </th>
          <th scope="col" data-numeric>
            Errors
          </th>
          <th scope="col" data-numeric>
            Latency
          </th>
          <th scope="col">Traffic</th>
        </tr>
      </thead>
      <tbody>
        {busiest.map(({ id, region, latency, hours }) => {
          const today = hours.slice(-24);
          const { requests, errorRate } = total(today);
          return (
            <tr key={id}>
              <th scope="row">
                <Link href={href(`/services/${id}`)}>{id}</Link>
              </th>
              <td>{region}</td>
              <td data-numeric>
                <Num value={requests} />
              </td>
              <td data-numeric>{format.percent(errorRate)}</td>
              <td data-numeric>
                <Num value={latency} /> ms
              </td>
              <td data-controls>
                <Sparkline
                  className="sparkline-cell"
                  values={today.map((hour) => hour.requests)}
                  label={`Requests of ${id} in the last 24 hours`}
                />
              </td>
            </tr>
          );
        })}
      </tbody>
    </DataTable>
  );
}
