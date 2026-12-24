import { LineChart, Stack } from "@cofob/design-system-react";
import { useMemo, useState, type CSSProperties } from "react";
import { useSettings } from "../store/store";
import type { Hour } from "../types";
import { errorRate } from "./traffic";

const percent = { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 } as const;
/** The two plots have the same axis, so they need the same space for its texts. */
const axis = { "--cf-line-chart-axis-width": "4rem" };
const requestsStyle = { ...axis, "--cf-line-chart-height": "11rem" } as CSSProperties;
const errorsStyle = { ...axis, "--cf-line-chart-height": "4rem" } as CSSProperties;

/** Two plots with one cursor: requests and error rate. */
export function TrafficPlot({ hours }: { hours: readonly Hour[] }) {
  const { locale, timeZone } = useSettings();
  const [cursor, setCursor] = useState<number | null>(null);
  const requests = useMemo(
    () => [
      { label: "Requests", area: true, points: hours.map((hour) => ({ x: hour.time, y: hour.requests })) },
    ],
    [hours],
  );
  const errors = useMemo(
    () => [
      {
        label: "Error rate",
        tone: "danger" as const,
        points: hours.map((hour) => ({ x: hour.time, y: errorRate(hour) })),
      },
    ],
    [hours],
  );
  const shared = {
    xType: "time",
    labelHidden: true,
    locale,
    timeZone,
    cursor,
    onCursorChange: setCursor,
  } as const;
  // Without this, a chart of very few errors looks like a chart of many.
  const fewErrors = hours.every((hour) => errorRate(hour) < 0.01);

  return (
    <Stack>
      <LineChart label="Requests by hour" series={requests} style={requestsStyle} {...shared} />
      <LineChart
        label="Error rate by hour"
        series={errors}
        formatY={percent}
        maxY={fewErrors ? 0.01 : undefined}
        style={errorsStyle}
        {...shared}
      />
    </Stack>
  );
}
