import { api } from "../api";
import type { Incident, IncidentStatus } from "../types";
import { change, getItems } from "./store";

export function setIncidentStatus(incident: Incident, status: IncidentStatus, text: string) {
  return change("incidents", {
    ids: [incident.id],
    update: (current) => ({ ...current, status, updates: [...current.updates, { time: Date.now(), text }] }),
    request: () => api.updateIncident(incident.id, status, text),
    failure: "The incident did not change",
  });
}

export function markNotificationsRead(ids = unreadIds()) {
  if (ids.length === 0) return;
  void change("notifications", {
    ids,
    update: (notification) => ({ ...notification, read: true }),
    request: () => api.markRead(ids),
    failure: "The notifications did not change",
  });
}

const unreadIds = () => getItems("notifications").flatMap(({ id, read }) => (read ? [] : [id]));
