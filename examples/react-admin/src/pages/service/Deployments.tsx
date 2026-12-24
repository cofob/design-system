import {
  Button,
  ConfirmDialog,
  EmptyState,
  Link,
  TableEmpty,
  TableSkeleton,
  Text,
} from "@cofob/design-system-react";
import { useState } from "react";
import { DataTable } from "../../components/DataTable";
import { DeploymentStatus } from "../../components/DeploymentStatus";
import { Ago, useFormat } from "../../components/format";
import { LoadError } from "../../components/LoadError";
import { MemberName } from "../../components/MemberName";
import { href } from "../../router";
import { deploymentPath, startDeployment } from "../../store/deployments";
import { load, useResource } from "../../store/store";
import type { Deployment, Service } from "../../types";

const COLUMNS = 6;

export function Deployments({ service }: { service: Service }) {
  const format = useFormat();
  const { data, error, loading } = useResource("deployments");
  const [target, setTarget] = useState<Deployment>();
  const [open, setOpen] = useState(false);
  const deployments = data
    ?.filter(({ serviceId }) => serviceId === service.id)
    .sort((a, b) => b.version - a.version);
  const running = deployments?.some(({ status }) => status === "running");

  return (
    <>
      {error && (
        <LoadError
          title="The deployments did not load"
          error={error}
          loading={loading}
          onRetry={() => void load("deployments")}
        />
      )}
      {(deployments || !error) && (
        <DataTable label={`Deployments of ${service.id}`} minWidth="52rem">
          <thead>
            <tr>
              <th scope="col">Version</th>
              <th scope="col">Status</th>
              <th scope="col">Change</th>
              <th scope="col">Started</th>
              <th scope="col" data-numeric>
                Duration
              </th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          {!deployments ? (
            <TableSkeleton columns={COLUMNS} rows={6} label="Loading deployments" />
          ) : deployments.length === 0 ? (
            <TableEmpty columns={COLUMNS}>
              <EmptyState title="No deployments" />
            </TableEmpty>
          ) : (
            <tbody>
              {deployments.map((deployment) => (
                <tr key={deployment.id}>
                  <th scope="row">
                    <Link href={href(deploymentPath(deployment))}>{deployment.version}</Link>
                  </th>
                  <td>
                    <DeploymentStatus status={deployment.status} />
                  </td>
                  <td>
                    {deployment.message}
                    <Text size="sm" tone="muted">
                      {deployment.commit}, <MemberName id={deployment.memberId} />
                    </Text>
                  </td>
                  <td>
                    <Ago value={deployment.startedAt} />
                  </td>
                  <td data-numeric>
                    {deployment.finishedAt && format.duration(deployment.finishedAt - deployment.startedAt)}
                  </td>
                  <td data-controls>
                    {deployment.version === service.version
                      ? "Live"
                      : deployment.status === "succeeded" && (
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={running}
                            aria-label={`Roll back to version ${deployment.version}`}
                            onClick={() => {
                              setTarget(deployment);
                              setOpen(true);
                            }}
                          >
                            Roll back
                          </Button>
                        )}
                  </td>
                </tr>
              ))}
            </tbody>
          )}
        </DataTable>
      )}
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Roll back ${service.id} to version ${target?.version}?`}
        description={`Version ${service.version} stops after the new instances answer. The variables do not change.`}
        confirmLabel="Roll back"
        onConfirm={() => target && startDeployment(service.id, target.version)}
      />
    </>
  );
}
