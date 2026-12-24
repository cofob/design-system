import { StatusIndicator, type Tone } from "@cofob/design-system-react";
import { useResource } from "../store/store";
import type { Service, ServiceStatus as Status } from "../types";

const tones: Record<Status, Tone> = { running: "success", stopped: "neutral", failed: "danger" };

/** Status of a service. A running deployment and a running restore come first. */
export function ServiceStatus({ service }: { service: Service }) {
  const deployments = useResource("deployments").data;
  const backups = useResource("backups").data;
  if (deployments?.some(({ serviceId, status }) => serviceId === service.id && status === "running"))
    return (
      <StatusIndicator tone="info" animated>
        deploying
      </StatusIndicator>
    );
  if (backups?.some(({ restore }) => restore?.targetId === service.id))
    return (
      <StatusIndicator tone="info" animated>
        restoring
      </StatusIndicator>
    );
  return <StatusIndicator tone={tones[service.status]}>{service.status}</StatusIndicator>;
}
