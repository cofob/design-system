export const statuses = ["running", "stopped", "failed"] as const;
export type ServiceStatus = (typeof statuses)[number];

export const serviceTypes = ["web", "worker", "cron"] as const;
export type ServiceType = (typeof serviceTypes)[number];

export const regions = ["Helsinki", "Frankfurt", "Ashburn", "Singapore"] as const;
export type Region = (typeof regions)[number];

export const memorySizes = [256, 512, 1024, 2048, 4096] as const;

/** Traffic of one hour. */
export interface Hour {
  time: number;
  requests: number;
  errors: number;
}

export interface UptimeDay {
  time: number;
  downtimeMinutes: number;
}

export interface Service {
  /** The name. It is unique and does not change. */
  id: string;
  type: ServiceType;
  region: Region;
  status: ServiceStatus;
  repository: string;
  branch: string;
  description: string;
  autoDeploy: boolean;
  instances: number;
  /** Megabytes for each instance. */
  memory: number;
  healthPath: string;
  version: number;
  deployedAt: number;
  /** 95th percentile of the response time in milliseconds. */
  latency: number;
  /** The last seven days, from the oldest to the newest hour. */
  hours: Hour[];
  /** The last 90 days, from the oldest to the newest day. */
  uptime: UptimeDay[];
}

export type NewService = Pick<Service, "id" | "type" | "region" | "repository">;
export type ServiceSettings = Pick<
  Service,
  "branch" | "description" | "autoDeploy" | "instances" | "memory" | "healthPath"
>;

export type DeploymentStatus = "running" | "succeeded" | "failed" | "canceled";

export interface DeploymentStep {
  id: string;
  label: string;
  command: string;
  output: string[];
}

export interface Deployment {
  id: string;
  serviceId: string;
  version: number;
  /** Version that a rollback starts again. */
  rollbackTo?: number;
  commit: string;
  message: string;
  memberId: string;
  status: DeploymentStatus;
  startedAt: number;
  finishedAt?: number;
  steps: DeploymentStep[];
  /** Index of the step that runs, or of the last step that ran. */
  step: number;
}

export const logLevels = ["debug", "info", "warn", "error"] as const;
export type LogLevel = (typeof logLevels)[number];

export interface LogLine {
  id: number;
  time: number;
  level: LogLevel;
  text: string;
}

export interface Variable {
  id: string;
  key: string;
  value: string;
  secret: boolean;
}

export const roles = ["owner", "admin", "developer", "viewer"] as const;
export type Role = (typeof roles)[number];

export interface Member {
  id: string;
  name: string;
  email: string;
  role: Role;
  online: boolean;
  twoFactor: boolean;
  lastActiveAt: number;
  /** An invitation that nobody accepted yet. */
  invited: boolean;
  /** Services that the member can open. An empty list means all services. */
  serviceIds: string[];
}

export interface Invitation {
  emails: string[];
  role: Role;
  serviceIds: string[];
}

export type Access = Record<Role, string[]>;

export const backupKinds = ["scheduled", "manual", "imported"] as const;
export type BackupKind = (typeof backupKinds)[number];

export interface Restore {
  targetId: string;
  progress: number;
}

export interface Backup {
  id: string;
  serviceId: string;
  kind: BackupKind;
  size: number;
  createdAt: number;
  /** The restore that runs now. */
  restore?: Restore;
}

export type IncidentStatus = "open" | "acknowledged" | "resolved";

export interface Incident {
  id: string;
  serviceId: string;
  title: string;
  status: IncidentStatus;
  startedAt: number;
  updates: { time: number; text: string }[];
}

export const notificationKinds = ["deployments", "backups", "incidents"] as const;
export type NotificationKind = (typeof notificationKinds)[number];

export interface Notification {
  id: string;
  kind: NotificationKind;
  title: string;
  path: string;
  createdAt: number;
  read: boolean;
}
