import { EmptyState, Link, Timeline } from "@cofob/design-system-react";
import { href } from "../router";
import { deploymentPath } from "../store/deployments";
import type { Deployment } from "../types";
import { deploymentTones } from "./DeploymentStatus";
import { Ago } from "./format";
import { MemberName } from "./MemberName";

interface DeploymentTimelineProps {
  deployments: readonly Deployment[];
  limit: number;
  showService?: boolean;
}

export function DeploymentTimeline({ deployments, limit, showService }: DeploymentTimelineProps) {
  if (deployments.length === 0) return <EmptyState title="No deployments" />;
  return (
    <Timeline
      items={deployments
        .toSorted((a, b) => b.startedAt - a.startedAt)
        .slice(0, limit)
        .map((deployment) => ({
          id: deployment.id,
          tone: deploymentTones[deployment.status],
          toneLabel: deployment.status,
          title: (
            <Link href={href(deploymentPath(deployment))}>
              {showService && `${deployment.serviceId} `}
              {deployment.version}
            </Link>
          ),
          time: <Ago value={deployment.startedAt} />,
          dateTime: new Date(deployment.startedAt).toISOString(),
          body: (
            <>
              {deployment.message}, <MemberName id={deployment.memberId} />
            </>
          ),
        }))}
    />
  );
}
