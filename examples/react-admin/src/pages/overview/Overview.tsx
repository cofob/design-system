import { Button, Link, Stack } from "@cofob/design-system-react";
import { Loaded } from "../../components/Loaded";
import { Page } from "../../components/Page";
import { Panel } from "../../components/Panel";
import { sumHours } from "../../components/traffic";
import { TrafficChart } from "../../components/TrafficChart";
import { href, navigate } from "../../router";
import { load, useResource } from "../../store/store";
import { Incidents } from "../../components/Incidents";
import { BusiestServices } from "./BusiestServices";
import { KeyFigures } from "./KeyFigures";
import { Quotas } from "./Quotas";
import { Regions } from "./Regions";
import { Columns } from "../../components/Columns";
import { DeploymentTimeline } from "../../components/DeploymentTimeline";

export function Overview() {
  const services = useResource("services");
  const incidents = useResource("incidents");
  const deployments = useResource("deployments");

  return (
    <Page
      title="Overview"
      actions={<Button onClick={() => navigate("/services?dialog=add")}>Add service</Button>}
    >
      <Columns
        side={
          <>
            <Stack>
              <Panel title="Incidents">
                <Loaded name="incidents" resource={incidents} onRetry={() => void load("incidents")}>
                  {(data) => <Incidents incidents={data} />}
                </Loaded>
              </Panel>
              <Panel title="Quotas">
                <Quotas />
              </Panel>
              <Panel title="Requests by region in 24 hours">
                <Loaded name="services" resource={services} onRetry={() => void load("services")}>
                  {(data) => <Regions services={data} />}
                </Loaded>
              </Panel>
            </Stack>
            <Panel
              title="Recent deployments"
              actions={<Link href={href("/services?sort=-deployed")}>By service</Link>}
            >
              <Loaded name="deployments" resource={deployments} onRetry={() => void load("deployments")}>
                {(data) => <DeploymentTimeline deployments={data} limit={10} showService />}
              </Loaded>
            </Panel>
          </>
        }
      >
        <Loaded name="services" resource={services} onRetry={() => void load("services")}>
          {(data) => (
            <>
              <KeyFigures services={data} deployments={deployments.data ?? []} />
              <Panel title="Requests by hour">
                <TrafficChart hours={sumHours(data)} />
              </Panel>
              <Panel title="Busiest services in 24 hours">
                <BusiestServices services={data} />
              </Panel>
            </>
          )}
        </Loaded>
      </Columns>
    </Page>
  );
}
