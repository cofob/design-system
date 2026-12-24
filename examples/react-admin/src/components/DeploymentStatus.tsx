import { StatusIndicator, type Tone } from "@cofob/design-system-react";
import type { DeploymentStatus as Status } from "../types";

export const deploymentTones: Record<Status, Tone> = {
  running: "info",
  succeeded: "success",
  failed: "danger",
  canceled: "neutral",
};

export function DeploymentStatus({ status }: { status: Status }) {
  return (
    <StatusIndicator tone={deploymentTones[status]} animated={status === "running"}>
      {status}
    </StatusIndicator>
  );
}
