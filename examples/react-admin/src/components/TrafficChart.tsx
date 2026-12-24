import { Inline, SegmentedControl, Stack, Text } from "@cofob/design-system-react";
import { useState } from "react";
import type { Hour } from "../types";
import { DataTable } from "./DataTable";
import { useFormat } from "./format";
import { errorRate, total } from "./traffic";
import { TrafficPlot } from "./TrafficPlot";

const ranges = [
  { value: "24", label: "24 hours" },
  { value: "72", label: "3 days" },
  { value: "168", label: "7 days" },
];

const views = [
  { value: "chart", label: "Chart" },
  { value: "table", label: "Table" },
];

/** Requests and error rate for each hour, as a chart or a table. */
export function TrafficChart({ hours }: { hours: readonly Hour[] }) {
  const format = useFormat();
  const [range, setRange] = useState("24");
  const [view, setView] = useState("chart");
  const visible = hours.slice(-Number(range));
  const sums = total(visible);

  return (
    <Stack>
      <Inline justify="between" className="cf-screen-only">
        <SegmentedControl
          label="Time range"
          labelHidden
          size="sm"
          options={ranges}
          value={range}
          onValueChange={setRange}
        />
        <SegmentedControl
          label="View"
          labelHidden
          size="sm"
          options={views}
          value={view}
          onValueChange={setView}
        />
      </Inline>
      <Text size="sm" tone="muted">
        {format.number(sums.requests)} requests, {format.percent(sums.errorRate)} errors
      </Text>
      {view === "chart" ? (
        <TrafficPlot key={range} hours={visible} />
      ) : (
        <DataTable label="Requests by hour" density="compact" minWidth="24rem" maxHeight="22rem">
          <thead>
            <tr>
              <th scope="col">Hour</th>
              <th scope="col" data-numeric>
                Requests
              </th>
              <th scope="col" data-numeric>
                Errors
              </th>
              <th scope="col" data-numeric>
                Error rate
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.toReversed().map((hour) => (
              <tr key={hour.time}>
                <th scope="row">
                  {format.date(hour.time)}, {format.time(hour.time)}
                </th>
                <td data-numeric>{format.number(hour.requests)}</td>
                <td data-numeric>{format.number(hour.errors)}</td>
                <td data-numeric>{format.percent(errorRate(hour))}</td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </Stack>
  );
}
