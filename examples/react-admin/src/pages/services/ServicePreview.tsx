import { Link, Stack } from "@cofob/design-system-react";
import { Panel } from "../../components/Panel";
import { ServiceDeployments, ServiceDetails } from "../../components/ServiceDetails";
import { ServiceStatus } from "../../components/ServiceStatus";
import { TrafficChart } from "../../components/TrafficChart";
import { href } from "../../router";
import type { Service } from "../../types";

/** The service of one row, beside the table. */
export function ServicePreview({ service }: { service: Service }) {
  return (
    <>
      <Stack>
        <Panel title={service.id} actions={<Link href={href(`/services/${service.id}`)}>Open</Link>}>
          <ServiceStatus service={service} />
          <TrafficChart hours={service.hours} />
        </Panel>
        <ServiceDetails service={service} />
      </Stack>
      <ServiceDeployments service={service} />
    </>
  );
}
