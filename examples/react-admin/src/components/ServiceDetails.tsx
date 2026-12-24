import { Code, DescriptionList, Link } from "@cofob/design-system-react";
import { href } from "../router";
import { deploymentPath } from "../store/deployments";
import { load, useResource } from "../store/store";
import type { Service } from "../types";
import { DeploymentTimeline } from "./DeploymentTimeline";
import { Ago, useFormat } from "./format";
import { Loaded } from "./Loaded";
import { Panel } from "./Panel";

export function ServiceDetails({ service }: { service: Service }) {
  const format = useFormat();
  const { id, type, repository, branch, region, instances, memory, version, deployedAt } = service;
  return (
    <Panel title="Details" description={service.description}>
      <DescriptionList
        layout="side-by-side"
        divided
        termWidth="8rem"
        items={[
          ...(type === "web"
            ? [{ term: "Address", description: <Code copyable>{`https://${id}.example.com`}</Code> }]
            : []),
          { term: "Internal", description: <Code copyable>{`${id}.internal:8080`}</Code> },
          { term: "Repository", description: <Code copyable>{repository}</Code> },
          { term: "Branch", description: branch },
          { term: "Region", description: region },
          { term: "Size", description: `${format.number(instances)} × ${format.memory(memory)}` },
          {
            term: "Version",
            description: version ? (
              <>
                <Link href={href(deploymentPath({ serviceId: id, version }))}>{version}</Link>
                , <Ago value={deployedAt} />
              </>
            ) : (
              "No version yet"
            ),
          },
        ]}
      />
    </Panel>
  );
}

export function ServiceDeployments({ service }: { service: Service }) {
  const deployments = useResource("deployments");
  return (
    <Panel title="Recent deployments">
      <Loaded name="deployments" resource={deployments} onRetry={() => void load("deployments")}>
        {(data) => (
          <DeploymentTimeline
            deployments={data.filter(({ serviceId }) => serviceId === service.id)}
            limit={8}
          />
        )}
      </Loaded>
    </Panel>
  );
}
