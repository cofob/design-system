import type {
  Access,
  Backup,
  BackupKind,
  Deployment,
  Incident,
  Invitation,
  Member,
  NewService,
  Notification,
  Service,
  ServiceSettings,
  ServiceStatus,
  Variable,
} from "../types";
import { ApiError } from "./errors";
import { readLog } from "./logs";
import { createSteps } from "./pipeline";
import { createDatabase, currentMemberId } from "./seed";
import { DAY, HOUR } from "./seed-services";

/** Megabytes that all instances together can use. */
export const MEMORY_LIMIT = 65_536;

const db = createDatabase(Date.now());
let nextId = 1;

function find<Item extends { id: string }>(items: Item[], id: string): Item {
  const item = items.find((candidate) => candidate.id === id);
  if (!item) throw new ApiError(`${id} does not exist.`);
  return item;
}

function remove<Item extends { id: string }>(items: Item[], ids: readonly string[]) {
  for (const id of ids) {
    const index = items.findIndex((item) => item.id === id);
    if (index >= 0) items.splice(index, 1);
  }
}

function notify(input: Omit<Notification, "id" | "createdAt" | "read">) {
  db.notifications.unshift({ ...input, id: `new-${nextId++}`, createdAt: Date.now(), read: false });
}

/* Services */

export const getServices = (): Service[] => db.services;

export function createService(input: NewService): Service {
  const errors: Record<string, string> = {};
  if (!/^[a-z][a-z0-9-]{1,29}$/.test(input.id))
    errors.id = "Use 2 to 30 lowercase letters, digits, and hyphens. Start with a letter.";
  else if (db.services.some(({ id }) => id === input.id)) errors.id = `${input.id} exists already.`;
  if (!/^[\w.-]+(\/[\w.-]+)+$/.test(input.repository))
    errors.repository = "Enter a repository such as git.example.com/platform/shop.";
  if (Object.keys(errors).length > 0) throw new ApiError("The service has errors.", errors);

  const now = Date.now();
  const hour = Math.floor(now / HOUR) * HOUR;
  const today = Math.floor(now / DAY) * DAY;
  const service: Service = {
    ...input,
    status: "stopped",
    description: "",
    branch: "main",
    autoDeploy: true,
    instances: 1,
    memory: 256,
    healthPath: input.type === "web" ? "/healthz" : "",
    version: 0,
    deployedAt: now,
    latency: 0,
    hours: Array.from({ length: 168 }, (_, i) => ({ time: hour - (167 - i) * HOUR, requests: 0, errors: 0 })),
    uptime: Array.from({ length: 90 }, (_, i) => ({ time: today - (89 - i) * DAY, downtimeMinutes: 0 })),
  };
  db.services.push(service);
  db.variables.set(service.id, [
    {
      id: `${service.id}-DATABASE_URL`,
      key: "DATABASE_URL",
      value: "postgres://db.internal/new",
      secret: true,
    },
  ]);
  return service;
}

export function setServiceStatus(ids: readonly string[], status: ServiceStatus) {
  for (const id of ids) find(db.services, id).status = status;
}

export function updateService(id: string, settings: ServiceSettings): Service {
  const errors: Record<string, string> = {};
  const others = db.services.filter((service) => service.id !== id);
  const used = others.reduce((sum, { instances, memory }) => sum + instances * memory, 0);
  if (!/^[\w./-]+$/.test(settings.branch)) errors.branch = "Enter a branch without spaces.";
  if (settings.healthPath && !settings.healthPath.startsWith("/"))
    errors.healthPath = "Start the path with a slash.";
  if (used + settings.instances * settings.memory > MEMORY_LIMIT)
    errors.instances = `Only ${Math.floor((MEMORY_LIMIT - used) / settings.memory)} instances of this size fit in the memory quota.`;
  if (Object.keys(errors).length > 0) throw new ApiError("The settings have errors.", errors);
  return Object.assign(find(db.services, id), settings);
}

export const deleteServices = (ids: readonly string[]) => remove(db.services, ids);

export function deleteServiceWithBackups(id: string) {
  remove(db.services, [id]);
  db.backups = db.backups.filter(({ serviceId }) => serviceId !== id);
}

export function restoreServices(services: Service[]) {
  db.services.push(...services);
}

export const getLog = (serviceId: string, after?: number) => readLog(find(db.services, serviceId), after);

export const getVariables = (serviceId: string): Variable[] => db.variables.get(serviceId) ?? [];

export function setVariables(serviceId: string, variables: Variable[]): Variable[] {
  db.variables.set(serviceId, variables);
  return variables;
}

/* Deployments */

export const getDeployments = (): Deployment[] => db.deployments;
export const getDeployment = (id: string): Deployment => find(db.deployments, id);

const LINE_DELAY = 260;

/** Runs the steps with timers, like a build machine. The browser only polls the result. */
function run(deployment: Deployment, service: Service) {
  const plan = createSteps(service, deployment.version, deployment.rollbackTo !== undefined);
  const hasDatabase = getVariables(service.id).some(({ key, value }) => key === "DATABASE_URL" && value);
  if (!hasDatabase) plan.at(-1)!.output = ["error: DATABASE_URL is not set", "The release was stopped"];

  const finish = (status: "succeeded" | "failed") => {
    deployment.status = status;
    deployment.finishedAt = Date.now();
    if (status === "succeeded") {
      Object.assign(service, {
        status: "running",
        version: deployment.version,
        deployedAt: deployment.finishedAt,
      });
      for (const incident of db.incidents)
        if (incident.serviceId === service.id && incident.status !== "resolved") {
          incident.status = "resolved";
          incident.updates.push({ time: Date.now(), text: `Version ${deployment.version} is live.` });
        }
    }
    notify({
      kind: "deployments",
      title:
        status === "succeeded"
          ? `${service.id} ${deployment.version} is live`
          : `${service.id} ${deployment.version} failed`,
      path: `/services/${service.id}/deployments/${deployment.version}`,
    });
  };

  const advance = () => {
    if (deployment.status !== "running") return;
    const output = deployment.steps[deployment.step]!.output;
    const planned = plan[deployment.step]!.output;
    if (output.length < planned.length) output.push(planned[output.length]!);
    else if (deployment.step < plan.length - 1) deployment.step += 1;
    else return finish(hasDatabase ? "succeeded" : "failed");
    setTimeout(advance, LINE_DELAY);
  };
  setTimeout(advance, LINE_DELAY);
}

export function startDeployment(serviceId: string, rollbackTo?: number): Deployment {
  const service = find(db.services, serviceId);
  const history = db.deployments.filter((deployment) => deployment.serviceId === serviceId);
  if (history.some(({ status }) => status === "running"))
    throw new ApiError(`Another deployment of ${serviceId} runs.`);
  const version = Math.max(service.version, ...history.map((deployment) => deployment.version)) + 1;
  const source = history.find((deployment) => deployment.version === (rollbackTo ?? service.version));
  const deployment: Deployment = {
    id: `${serviceId}-${version}`,
    serviceId,
    version,
    ...(rollbackTo !== undefined && { rollbackTo }),
    commit: rollbackTo !== undefined && source ? source.commit : (0x4f3a21c + version * 7919).toString(16),
    message: rollbackTo !== undefined ? `Go back to version ${rollbackTo}` : "Deploy the last commit",
    memberId: currentMemberId,
    status: "running",
    startedAt: Date.now(),
    steps: createSteps(service, version, rollbackTo !== undefined).map((step) => ({ ...step, output: [] })),
    step: 0,
  };
  db.deployments.push(deployment);
  run(deployment, service);
  return deployment;
}

export function cancelDeployment(id: string): Deployment {
  const deployment = find(db.deployments, id);
  if (deployment.status === "running") {
    deployment.status = "canceled";
    deployment.finishedAt = Date.now();
  }
  return deployment;
}

/* Members */

export const getMembers = (): Member[] => db.members;
export const getAccess = (): Access => db.access;

export function setAccess(access: Access) {
  db.access = access;
}

const requireOwner = (members: readonly Member[]) => {
  if (!members.some(({ role }) => role === "owner")) throw new ApiError("One owner must stay.");
};

export function updateMember(id: string, changes: Partial<Member>) {
  requireOwner(db.members.map((member) => (member.id === id ? { ...member, ...changes } : member)));
  Object.assign(find(db.members, id), changes);
}

export function invite({ emails, role, serviceIds }: Invitation): Member[] {
  const taken = emails.filter((email) => db.members.some((member) => member.email === email));
  if (taken.length > 0)
    throw new ApiError("The invitation has errors.", { emails: `${taken.join(", ")}: already a member.` });
  const members = emails.map((email): Member => ({
    id: email,
    name: email,
    email,
    role,
    serviceIds,
    online: false,
    twoFactor: false,
    lastActiveAt: Date.now(),
    invited: true,
  }));
  db.members.push(...members);
  return members;
}

export function deleteMember(id: string) {
  requireOwner(db.members.filter((member) => member.id !== id));
  remove(db.members, [id]);
}

export function restoreMember(member: Member) {
  db.members.push(member);
}

/* Backups */

export const getBackups = (): Backup[] => db.backups;
export const getBackup = (id: string): Backup => find(db.backups, id);

export function createBackup(serviceId: string, kind: BackupKind, size?: number): Backup {
  const previous = db.backups.find((backup) => backup.serviceId === serviceId);
  const backup: Backup = {
    id: `${serviceId}-new-${nextId++}`,
    serviceId,
    kind,
    size: size ?? previous?.size ?? 2_400_000,
    createdAt: Date.now(),
  };
  db.backups.push(backup);
  return backup;
}

export const deleteBackups = (ids: readonly string[]) => remove(db.backups, ids);

export function undeleteBackups(backups: Backup[]) {
  db.backups.push(...backups);
}

export function startRestore(id: string, targetId: string): Backup {
  const backup = find(db.backups, id);
  const target = find(db.services, targetId);
  if (backup.restore) throw new ApiError("This backup is in use by another restore.");
  const restore = (backup.restore = { targetId, progress: 0 });
  const previousStatus = target.status;
  target.status = "stopped";
  const advance = () => {
    restore.progress += 10;
    if (restore.progress < 100) return void setTimeout(advance, 350);
    delete backup.restore;
    target.status = previousStatus;
    notify({
      kind: "backups",
      title: `${targetId} is restored`,
      path: `/services/${targetId}`,
    });
  };
  setTimeout(advance, 350);
  return backup;
}

/* Incidents and notifications */

export const getIncidents = (): Incident[] => db.incidents;

export function updateIncident(id: string, status: Incident["status"], text: string) {
  const incident = find(db.incidents, id);
  incident.status = status;
  incident.updates.push({ time: Date.now(), text });
}

export const getNotifications = (): Notification[] => db.notifications;

export function markRead(ids: readonly string[]) {
  for (const id of ids) find(db.notifications, id).read = true;
}
