import { toast } from "@cofob/design-system-react";
import { api, wait } from "../api";
import { navigate } from "../router";
import type { Deployment } from "../types";
import { load, putItems } from "./store";

const POLL_INTERVAL = 400;

export const deploymentPath = ({ serviceId, version }: Pick<Deployment, "serviceId" | "version">) =>
  `/services/${serviceId}/deployments/${version}`;

/** Copies the running deployment into the store until it ends. */
async function follow(started: Deployment): Promise<Deployment> {
  let deployment = started;
  while (deployment.status === "running") {
    await wait(POLL_INTERVAL);
    try {
      deployment = await api.getDeployment(started.id);
      putItems("deployments", [deployment]);
    } catch {
      // The deployment continues without the browser. The next request can succeed.
    }
  }
  void load("services");
  void load("incidents");
  void load("notifications");
  if (deployment.status !== "succeeded") throw new Error(deployment.steps[deployment.step]?.output[0]);
  return deployment;
}

/** Starts a deployment and returns when the server accepts it. A message shows the result later. */
export async function startDeployment(serviceId: string, rollbackTo?: number): Promise<Deployment> {
  const started = await api.startDeployment(serviceId, rollbackTo);
  putItems("deployments", [started]);
  const name = `${serviceId} ${started.version}`;
  const action = { label: "Open", onClick: () => navigate(deploymentPath(started)) };
  void toast
    .promise(follow(started), {
      pending: { title: `Deploying ${name}`, action },
      success: { title: `${name} is live`, action },
      error: { title: `${name} is not live`, action },
    })
    .catch(() => undefined);
  return started;
}

export async function cancelDeployment(id: string) {
  putItems("deployments", [await api.cancelDeployment(id)]);
}
