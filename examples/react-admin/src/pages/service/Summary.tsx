import { UptimeBar, type UptimePeriod } from "@cofob/design-system-react";
import { useFormat } from "../../components/format";
import { Incidents } from "../../components/Incidents";
import { Panel } from "../../components/Panel";
import { TrafficChart } from "../../components/TrafficChart";
import { useResource } from "../../store/store";
import type { Service } from "../../types";

export function Summary({ service }: { service: Service }) {
  const format = useFormat();
  const incidents = useResource("incidents").data?.filter(({ serviceId }) => serviceId === service.id);
  const downtime = service.uptime.reduce((sum, { downtimeMinutes }) => sum + downtimeMinutes, 0);
  const uptime = 1 - downtime / (service.uptime.length * 24 * 60);

  const periods = service.uptime.map(({ time, downtimeMinutes }): UptimePeriod => {
    const label = format.day(time);
    if (downtimeMinutes === 0) return { label, status: "Available", tone: "success" };
    return {
      label,
      status: downtimeMinutes < 30 ? "Short interruption" : "Interruption",
      tone: downtimeMinutes < 30 ? "warning" : "danger",
      description: format.duration(downtimeMinutes * 60_000),
    };
  });

  return (
    <>
      {incidents && incidents.length > 0 && (
        <Panel title="Incidents">
          <Incidents incidents={incidents} />
        </Panel>
      )}
      <Panel title="Availability in 90 days">
        <UptimeBar periods={periods} label={service.id} valueLabel={format.percent(uptime)} />
      </Panel>
      <Panel title="Requests by hour">
        <TrafficChart hours={service.hours} />
      </Panel>
    </>
  );
}
