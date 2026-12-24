import {
  Badge,
  Button,
  Disclosure,
  EmptyState,
  Inline,
  Link,
  Stack,
  Timeline,
  type Tone,
} from "@cofob/design-system-react";
import { href } from "../router";
import { setIncidentStatus } from "../store/incidents";
import type { Incident, IncidentStatus } from "../types";
import { useFormat } from "./format";

const tones: Record<IncidentStatus, Tone> = { open: "danger", acknowledged: "warning", resolved: "success" };
const order: IncidentStatus[] = ["open", "acknowledged", "resolved"];

export function Incidents({ incidents }: { incidents: readonly Incident[] }) {
  const format = useFormat();
  if (incidents.length === 0) return <EmptyState title="No incidents" />;
  const sorted = incidents.toSorted(
    (a, b) => order.indexOf(a.status) - order.indexOf(b.status) || b.startedAt - a.startedAt,
  );

  return (
    <Stack gap="none">
      {sorted.map((incident) => (
        <Disclosure
          key={incident.id}
          heading={
            <Inline gap="sm">
              {incident.title}
              <Badge tone={tones[incident.status]} size="sm">
                {incident.status}
              </Badge>
            </Inline>
          }
        >
          <Stack>
            <Timeline
              items={incident.updates.map(({ time, text }) => ({
                id: String(time),
                title: text,
                time: format.dateTime(time),
                dateTime: new Date(time).toISOString(),
              }))}
            />
            <Inline gap="sm">
              {incident.status === "open" && (
                <Button
                  size="sm"
                  onClick={() => void setIncidentStatus(incident, "acknowledged", "Ines Varga works on it.")}
                >
                  Acknowledge
                </Button>
              )}
              {incident.status !== "resolved" && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => void setIncidentStatus(incident, "resolved", "Closed by Ines Varga.")}
                >
                  Resolve
                </Button>
              )}
              <Link href={href(`/services/${incident.serviceId}`)}>Open {incident.serviceId}</Link>
            </Inline>
          </Stack>
        </Disclosure>
      ))}
    </Stack>
  );
}
