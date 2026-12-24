/** Everything that the pages calculate from the data. Runs in Node and in the browser. */

export const DAY = 86_400_000;

/** From the mildest to the most serious. */
export const impacts = {
  degraded: { label: "Slow or incomplete", tone: "warning" },
  partial: { label: "Partial outage", tone: "warning" },
  major: { label: "Outage", tone: "danger" },
};

export const updateStates = {
  investigating: { label: "Investigating", tone: "danger" },
  identified: { label: "Cause found", tone: "warning" },
  monitoring: { label: "Watching the correction", tone: "accent" },
  resolved: { label: "Resolved", tone: "success" },
};

const severity = Object.keys(impacts);
const worst = (incidents) =>
  incidents.map(({ impact }) => impact).sort((a, b) => severity.indexOf(b) - severity.indexOf(a))[0];

export const getServices = (status) => status.groups.flatMap(({ services }) => services);
export const getActive = (status) => status.incidents.filter(({ resolvedAt }) => !resolvedAt);
export const getIncidentsOf = (status, id) =>
  status.incidents.filter(({ services }) => services.includes(id));

/** `undefined` if the service works. */
export const getImpact = (status, id) =>
  worst(getActive(status).filter(({ services }) => services.includes(id)));

export function getMaintenance(status, now, service) {
  return status.maintenance.filter(
    ({ endsAt, services }) => Date.parse(endsAt) > now && (!service || services.includes(service)),
  );
}

export const getLength = ({ startedAt, resolvedAt }, now) =>
  (resolvedAt ? Date.parse(resolvedAt) : now) - Date.parse(startedAt);

/** The last 90 days in UTC, the oldest first. */
export function getDays(status, service, now) {
  const incidents = getIncidentsOf(status, service);
  const today = Math.floor(now / DAY) * DAY;
  return Array.from({ length: 90 }, (_, index) => {
    const start = today - (89 - index) * DAY;
    const parts = incidents.flatMap((incident) => {
      const from = Math.max(start, Date.parse(incident.startedAt));
      const to = Math.min(start + DAY, incident.resolvedAt ? Date.parse(incident.resolvedAt) : now);
      return to > from ? [{ impact: incident.impact, length: to - from }] : [];
    });
    const sum = (list) => list.reduce((total, { length }) => total + length, 0);
    return {
      start,
      impact: worst(parts),
      affected: sum(parts),
      down: sum(parts.filter(({ impact }) => impact !== "degraded")),
    };
  });
}

export const getUptime = (days) => 1 - days.reduce((sum, { down }) => sum + down, 0) / (days.length * DAY);

/** Months with incidents as `2026-12`, the newest first. */
export const getMonths = (incidents) => [...new Set(incidents.map(({ startedAt }) => startedAt.slice(0, 7)))];

export function filterIncidents(status, { month = "", query = "" }) {
  const names = new Map(getServices(status).map(({ id, name }) => [id, name]));
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return status.incidents.filter((incident) => {
    if (month && !incident.startedAt.startsWith(month)) return false;
    const text = [
      incident.title,
      ...incident.services.map((id) => names.get(id)),
      ...incident.updates.map((update) => update.text),
    ]
      .join(" ")
      .toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
