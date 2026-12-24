import {
  Alert,
  Button,
  Card,
  DescriptionList,
  EmptyState,
  Link,
  Split,
  Stack,
  Stepper,
  TerminalCodeBlock,
} from "@cofob/design-system-react";
import { useState } from "react";
import { DeploymentStatus } from "../../components/DeploymentStatus";
import { Ago, useFormat } from "../../components/format";
import { Loaded } from "../../components/Loaded";
import { MemberName } from "../../components/MemberName";
import { href } from "../../router";
import { cancelDeployment } from "../../store/deployments";
import { runSafely } from "../../store/runSafely";
import { load, useResource } from "../../store/store";
import type { Service } from "../../types";

export function DeploymentDetail({ service, version }: { service: Service; version: number }) {
  const format = useFormat();
  const deployments = useResource("deployments");
  const [canceling, setCanceling] = useState(false);

  return (
    <Loaded name="deployment" resource={deployments} onRetry={() => void load("deployments")}>
      {(data) => {
        const deployment = data.find((item) => item.serviceId === service.id && item.version === version);
        if (!deployment) return <EmptyState title={`No deployment with the number ${version}`} />;
        const { id, status, steps, step } = deployment;
        const started = steps.slice(0, step + 1);

        const cancel = () => {
          setCanceling(true);
          runSafely("The deployment continues", () =>
            cancelDeployment(id).finally(() => setCanceling(false)),
          );
        };

        return (
          <Split
            sideWidth="17rem"
            side={
              <Card>
                <Stack>
                  <DescriptionList
                    items={[
                      { term: "Status", description: <DeploymentStatus status={status} /> },
                      { term: "Change", description: deployment.message },
                      { term: "Commit", description: deployment.commit },
                      { term: "Member", description: <MemberName id={deployment.memberId} /> },
                      { term: "Started", description: <Ago value={deployment.startedAt} /> },
                      ...(deployment.finishedAt
                        ? [
                            {
                              term: "Duration",
                              description: format.duration(deployment.finishedAt - deployment.startedAt),
                            },
                          ]
                        : []),
                    ]}
                  />
                  {status === "running" && (
                    <Button variant="secondary" loading={canceling} onClick={cancel}>
                      Cancel deployment
                    </Button>
                  )}
                </Stack>
              </Card>
            }
          >
            <Stack gap="lg">
              <Stepper
                label="Steps of the deployment"
                currentStep={steps[step]!.id}
                items={steps.map(({ id: stepId, label }, index) => ({
                  id: stepId,
                  label,
                  state:
                    index < step || status === "succeeded"
                      ? "complete"
                      : index === step
                        ? "current"
                        : "upcoming",
                }))}
              />
              {status === "failed" && (
                <Alert tone="danger" title={`${steps[step]!.label} failed`}>
                  <p>{steps[step]!.output[0]}</p>
                  <p>
                    Version {service.version} did not change.{" "}
                    <Link href={href(`/services/${service.id}/variables`)}>Open the variables</Link>
                  </p>
                </Alert>
              )}
              {status === "canceled" && <Alert title={`Canceled during the step ${steps[step]!.label}`} />}
              <TerminalCodeBlock
                label="Output"
                entries={started.map(({ command, output }) => ({ command, output: output.join("\n") }))}
              />
            </Stack>
          </Split>
        );
      }}
    </Loaded>
  );
}
