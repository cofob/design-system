import type { Access, Backup, Deployment, Incident, Member, Notification, Service, Variable } from "../types";
import { createSteps } from "./pipeline";
import { createRandom, type Random } from "./random";
import { createServices, DAY, HOUR } from "./seed-services";

export const currentMemberId = "ines-varga";

const people: [name: string, role: Member["role"]][] = [
  ["Ines Varga", "owner"],
  ["Tomas Lindqvist", "owner"],
  ["Adaeze Obi", "admin"],
  ["Pavel Hrubec", "admin"],
  ["Mira Castellan", "developer"],
  ["Jonas Eklund", "developer"],
  ["Yuna Takemori", "developer"],
  ["Rafael Quental", "developer"],
  ["Sanne Dekhuijzen", "developer"],
  ["Oleh Marchuk", "developer"],
  ["Lucia Benavent", "viewer"],
  ["Kofi Asantewaa", "viewer"],
];

const messages = [
  "Return 404 for unknown accounts",
  "Update the database driver",
  "Limit uploads to 25 MB",
  "Fix the time zone in exports",
  "Close idle connections after 60 seconds",
  "Add an index for the list by date",
  "Write request IDs to the log",
  "Retry a failed request two times",
  "Remove the old session table",
  "Compress responses larger than 1 kB",
];

const slug = (name: string) => name.toLowerCase().replaceAll(" ", "-");

function createMembers(random: Random, now: number): Member[] {
  const members = people.map(([name, role], index) => ({
    id: slug(name),
    name,
    email: `${slug(name).replace("-", ".")}@example.com`,
    role,
    online: index === 0 || random.next() < 0.35,
    twoFactor: index === 0 || random.next() < 0.75,
    lastActiveAt: now - (index === 0 ? 0 : random.integer(1, 200)) * HOUR,
    invited: false,
    serviceIds: role === "viewer" ? ["shop", "status", "reports"] : [],
  }));
  const invited = ["new.colleague@example.com", "contractor@example.net"].map((email, index) => ({
    id: email,
    name: email,
    email,
    role: "developer" as const,
    online: false,
    twoFactor: false,
    lastActiveAt: now - (index * 3 + 2) * DAY,
    invited: true,
    serviceIds: index ? ["docs-site"] : [],
  }));
  return [...members, ...invited];
}

function createDeployments(random: Random, services: Service[], now: number): Deployment[] {
  return services.flatMap((service) => {
    // The newest deployment of a failed service did not go live.
    const failing = service.status === "failed" ? 1 : 0;
    let startedAt = failing ? now - 6 * HOUR - 5 * 60_000 : service.deployedAt;
    return Array.from({ length: random.integer(4, 9) }, (_, index): Deployment => {
      const version = service.version + failing - index;
      const failed = version > service.version || (version < service.version && random.next() < 0.1);
      const steps = createSteps(service, version, false);
      if (failed) steps[3]!.output = ["error: DATABASE_URL is not set", "The release was stopped"];
      const deployment: Deployment = {
        id: `${service.id}-${version}`,
        serviceId: service.id,
        version,
        commit: random.hex(7),
        message: random.pick(messages),
        memberId: slug(random.pick(people.slice(0, 10))[0]),
        status: failed ? "failed" : "succeeded",
        startedAt,
        finishedAt: startedAt + random.integer(38, 190) * 1000,
        steps,
        step: 3,
      };
      if (version > service.version) startedAt = service.deployedAt;
      else startedAt -= random.integer(5, 160) * HOUR + random.integer(0, 59) * 60_000;
      return deployment;
    });
  });
}

function createVariables(random: Random, service: Service): Variable[] {
  const values: [key: string, value: string, secret: boolean][] = [
    ["LOG_LEVEL", "info", false],
    ["PUBLIC_URL", `https://${service.id}.example.com`, false],
    ["SESSION_SECRET", random.hex(32), true],
    ["DATABASE_URL", `postgres://${service.id}:${random.hex(12)}@db.internal/${service.id}`, true],
    ["CACHE_TTL_SECONDS", String(random.pick([30, 60, 300])), false],
  ];
  return values
    .filter(([key]) => key !== "DATABASE_URL" || service.status !== "failed")
    .map(([key, value, secret]) => ({ id: `${service.id}-${key}`, key, value, secret }));
}

function createBackups(random: Random, services: Service[], now: number): Backup[] {
  return services
    .filter(({ type }) => type === "web")
    .flatMap((service) => {
      const size = random.integer(4, 900) * 1_000_000 * (random.next() < 0.2 ? 9 : 1);
      return Array.from({ length: 3 }, (_, index): Backup => ({
        id: `${service.id}-backup-${3 - index}`,
        serviceId: service.id,
        kind: index === 1 && random.next() < 0.5 ? "manual" : "scheduled",
        size: Math.round(size * (1 - index * 0.013)),
        createdAt: now - index * DAY - random.integer(60, 360) * 60_000,
      }));
    });
}

function createIncidents(now: number): Incident[] {
  return [
    {
      id: "exports-down",
      serviceId: "exports",
      title: "exports does not start",
      status: "open",
      startedAt: now - 6 * HOUR,
      updates: [{ time: now - 6 * HOUR, text: "The check failed: DATABASE_URL is not set." }],
    },
    {
      id: "ocr-worker-down",
      serviceId: "ocr-worker",
      title: "ocr-worker does not start",
      status: "acknowledged",
      startedAt: now - 6 * HOUR,
      updates: [
        { time: now - 6 * HOUR, text: "The check failed: DATABASE_URL is not set." },
        { time: now - 5 * HOUR, text: "Pavel Hrubec works on it." },
      ],
    },
    {
      id: "search-slow",
      serviceId: "search",
      title: "search answers slowly",
      status: "resolved",
      startedAt: now - 2 * DAY,
      updates: [
        { time: now - 2 * DAY, text: "The 95th percentile is above 2 seconds." },
        { time: now - 2 * DAY + 41 * 60_000, text: "A second instance runs. The time is normal again." },
      ],
    },
  ];
}

function createNotifications(now: number, backupCount: number): Notification[] {
  return [
    {
      id: "n1",
      kind: "incidents",
      title: "exports does not start",
      path: "/services/exports",
      createdAt: now - 6 * HOUR,
      read: false,
    },
    {
      id: "n2",
      kind: "incidents",
      title: "ocr-worker does not start",
      path: "/services/ocr-worker",
      createdAt: now - 6 * HOUR,
      read: false,
    },
    {
      id: "n3",
      kind: "backups",
      title: `${backupCount} scheduled backups are complete`,
      path: "/backups",
      createdAt: now - 9 * HOUR,
      read: true,
    },
  ];
}

export function createDatabase(now: number) {
  const random = createRandom(20);
  const services = createServices(random, now);
  const access: Access = {
    owner: ["read", "logs", "deploy", "variables", "delete", "backup", "restore", "members", "billing"],
    admin: ["read", "logs", "deploy", "variables", "delete", "backup", "restore", "members"],
    developer: ["read", "logs", "deploy", "variables", "backup"],
    viewer: ["read"],
  };
  return {
    services,
    deployments: createDeployments(random, services, now),
    variables: new Map(services.map((service) => [service.id, createVariables(random, service)])),
    members: createMembers(random, now),
    access,
    backups: createBackups(random, services, now),
    incidents: createIncidents(now),
    notifications: createNotifications(now, services.filter(({ type }) => type === "web").length),
  };
}

export type Database = ReturnType<typeof createDatabase>;
