import { Card, Grid, Sparkline, Stack, Stat, type StatTrend } from "@cofob/design-system-react";
import { useFormat } from "../../components/format";
import { sumHours, total } from "../../components/traffic";
import type { Deployment, Service } from "../../types";

const HOURS = 24;

interface Figure {
  label: string;
  value: string;
  /** Change from the day before, for example 0.05 for 5% more. */
  change: number;
  /** Which direction is good. Without it, the change is neutral. */
  better?: "up" | "down";
  history: number[];
  period: string;
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Adds the values of each group of `size` hours, so that the line has fewer points. */
const group = <Item,>(items: readonly Item[], size: number) =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, index) =>
    items.slice(index * size, (index + 1) * size),
  );

interface KeyFiguresProps {
  services: readonly Service[];
  deployments: readonly Deployment[];
}

export function KeyFigures({ services, deployments }: KeyFiguresProps) {
  const format = useFormat();
  const hours = sumHours(services);
  const lastHour = (hours.at(-1)?.time ?? 0) + HOUR;
  const today = total(hours.slice(-HOURS));
  const yesterday = total(hours.slice(-2 * HOURS, -HOURS));
  const blocks = group(hours.slice(-72), 3).map(total);
  const deploymentsPerDay = Array.from({ length: 14 }, (_, index) => {
    const end = lastHour - (13 - index) * DAY;
    return deployments.filter(({ startedAt }) => startedAt > end - DAY && startedAt <= end).length;
  });
  const sum = (values: readonly number[]) => values.reduce((result, value) => result + value, 0);
  const deployedNow = sum(deploymentsPerDay.slice(7));
  const deployedBefore = sum(deploymentsPerDay.slice(0, 7));
  const downtime = (from: number, to?: number) =>
    services.reduce(
      (sum, { uptime }) =>
        sum + uptime.slice(from, to).reduce((minutes, day) => minutes + day.downtimeMinutes, 0),
      0,
    );
  const availability = (minutes: number) => 1 - minutes / (30 * 24 * 60 * (services.length || 1));
  const downtimeHistory = group(services[0]?.uptime.slice(-90) ?? [], 3).map((_, index) =>
    downtime(index * 3, index * 3 + 3),
  );

  const figures: Figure[] = [
    {
      label: "Requests in 24 hours",
      value: format.compact(today.requests),
      change: today.requests / (yesterday.requests || 1) - 1,
      better: "up",
      history: blocks.map(({ requests }) => requests),
      period: "in a day",
    },
    {
      label: "Error rate in 24 hours",
      value: format.percent(today.errorRate),
      change: today.errorRate / (yesterday.errorRate || 1) - 1,
      better: "down",
      history: blocks.map(({ errorRate }) => errorRate),
      period: "in a day",
    },
    {
      label: "Availability in 30 days",
      value: format.percent(availability(downtime(-30))),
      change: availability(downtime(-30)) / availability(downtime(-60, -30)) - 1,
      better: "up",
      history: downtimeHistory.map((minutes) => -minutes),
      period: "in 30 days",
    },
    {
      label: "Deployments in 7 days",
      value: format.number(deployedNow),
      change: deployedNow / (deployedBefore || 1) - 1,
      history: deploymentsPerDay,
      period: "in 7 days",
    },
  ];

  const trend = ({ change, better }: Figure): StatTrend => {
    const direction = Math.abs(change) < 0.00005 ? "flat" : change > 0 ? "up" : "down";
    return {
      value: format.percent(Math.abs(change), Math.abs(change) < 0.01 ? 2 : 0),
      direction,
      tone: direction === "flat" || !better ? "neutral" : direction === better ? "success" : "danger",
    };
  };

  return (
    // Two grids, because three columns would leave one figure alone.
    <Grid columns={2} minColumnWidth="30rem">
      {group(figures, 2).map((pair) => (
        <Grid key={pair[0]!.label} columns={2} minColumnWidth="14rem">
          {pair.map((figure) => (
            <Card key={figure.label}>
              <Stack>
                <Stat
                  label={figure.label}
                  value={figure.value}
                  trend={trend(figure)}
                  description={figure.period}
                />
                <Sparkline values={figure.history} label={`${figure.label}: history`} tone="accent" area />
              </Stack>
            </Card>
          ))}
        </Grid>
      ))}
    </Grid>
  );
}
