import type { DeploymentStep, Service } from "../types";

/** The four steps of a deployment with their full output. */
export function createSteps(service: Service, version: number, rollback: boolean): DeploymentStep[] {
  const image = `registry.example.com/${service.id}:${version}`;
  const instances = Array.from({ length: service.instances }, (_, index) => index + 1);
  const steps = [
    {
      id: "build",
      label: "Build",
      command: `docker build --tag ${image} .`,
      output: [
        `Cloned ${service.repository}, branch ${service.branch}`,
        "[1/3] npm ci: 412 packages in 9 s",
        "[2/3] npm run build: 1.8 MB in 6 s",
        "[3/3] exported the image: 94 MB",
      ],
    },
    {
      id: "push",
      label: "Push",
      command: `docker push ${image}`,
      output: ["5 layers exist, 2 layers are new", "Pushed 11.4 MB"],
    },
    {
      id: "release",
      label: "Release",
      command: `berth release ${service.id} --version ${version}`,
      output: instances.map(
        (index) => `Instance ${index} of ${service.instances}: started in ${service.region}`,
      ),
    },
    {
      id: "check",
      label: "Check",
      command: `berth check ${service.id}`,
      output: [
        "Found all variables",
        service.healthPath ? `GET ${service.healthPath}: 200 in 18 ms` : "The process answers",
        `Version ${version} is live`,
      ],
    },
  ];
  // A rollback uses an image that exists already.
  return rollback ? steps.slice(2) : steps;
}
