import { Breadcrumbs, Button, EmptyState, TabNav } from "@cofob/design-system-react";
import type { ComponentType } from "react";
import { Columns, useWideScreen } from "../../components/Columns";
import { Loaded } from "../../components/Loaded";
import { Page } from "../../components/Page";
import { ServiceDeployments, ServiceDetails } from "../../components/ServiceDetails";
import { ServiceMenu } from "../../components/ServiceMenu";
import { ServiceStatus } from "../../components/ServiceStatus";
import { href, navigate, useSegments } from "../../router";
import { deploymentPath, startDeployment } from "../../store/deployments";
import { runSafely } from "../../store/runSafely";
import { load, useResource } from "../../store/store";
import type { Service } from "../../types";
import { DeploymentDetail } from "./DeploymentDetail";
import { Deployments } from "./Deployments";
import { Logs } from "./Logs";
import { Settings } from "./Settings";
import { Summary } from "./Summary";
import { Variables } from "./Variables";

const tabs: { id: string; label: string; content: ComponentType<{ service: Service }> }[] = [
  { id: "", label: "Summary", content: Summary },
  { id: "deployments", label: "Deployments", content: Deployments },
  { id: "logs", label: "Logs", content: Logs },
  { id: "variables", label: "Variables", content: Variables },
  { id: "settings", label: "Settings", content: Settings },
];

export function ServicePage() {
  const [, id = "", tabId = "", version] = useSegments();
  const services = useResource("services");
  const deploying = useResource("deployments").data?.some(
    ({ serviceId, status }) => serviceId === id && status === "running",
  );
  const service = services.data?.find((candidate) => candidate.id === id);
  const tab = tabs.find((candidate) => candidate.id === tabId) ?? tabs[0]!;
  const Content = tab.content;
  // On smaller screens, only the summary has the details, below its content.
  const beside = useWideScreen() || tab.id === "";
  const content = (current: Service) =>
    version && tab.id === "deployments" ? (
      <DeploymentDetail service={current} version={Number(version)} />
    ) : (
      <Content key={id} service={current} />
    );

  const deploy = () =>
    runSafely(`${id} is not deploying`, async () => navigate(deploymentPath(await startDeployment(id))));

  return (
    <Page
      title={id}
      documentTitle={version ? `${id} ${version}` : `${id}: ${tab.label}`}
      before={
        <Breadcrumbs
          items={[
            { label: "Services", href: href("/services") },
            { label: id, href: href(`/services/${id}`), current: !version },
            ...(version ? [{ label: `Deployment ${version}`, current: true }] : []),
          ]}
        />
      }
      status={service && <ServiceStatus service={service} />}
      actions={
        service && (
          <>
            <Button disabled={deploying} onClick={deploy}>
              Deploy
            </Button>
            <ServiceMenu service={service} size="md" />
          </>
        )
      }
    >
      <Loaded name="service" resource={services} onRetry={() => void load("services")}>
        {() =>
          service ? (
            <>
              <TabNav
                label={`Pages of ${id}`}
                links={tabs.map(({ id: path, label }) => ({
                  label,
                  href: href(`/services/${id}${path && `/${path}`}`),
                  current: path === tab.id,
                }))}
              />
              {beside ? (
                <Columns
                  side={
                    <>
                      <ServiceDetails service={service} />
                      <ServiceDeployments service={service} />
                    </>
                  }
                >
                  {content(service)}
                </Columns>
              ) : (
                content(service)
              )}
            </>
          ) : (
            <EmptyState
              title={`No service with the name ${id}`}
              action={<Button onClick={() => navigate("/services")}>All services</Button>}
            />
          )
        }
      </Loaded>
    </Page>
  );
}
