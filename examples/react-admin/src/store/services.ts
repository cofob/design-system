import { toast } from "@cofob/design-system-react";
import { api } from "../api";
import type { NewService, ServiceSettings } from "../types";
import { change, getItems, putItems, removeItems, removeWithUndo } from "./store";

export const countServices = (count: number) => `${count} ${count === 1 ? "service" : "services"}`;
const nameServices = (ids: readonly string[]) => (ids.length === 1 ? ids[0]! : countServices(ids.length));

export async function createService(input: NewService) {
  putItems("services", [await api.createService(input)]);
}

export async function saveServiceSettings(id: string, settings: ServiceSettings) {
  putItems("services", [await api.updateService(id, settings)]);
}

export async function setServicesRunning(ids: readonly string[], running: boolean) {
  const status = running ? "running" : "stopped";
  const done = await change("services", {
    ids,
    update: (service) => ({ ...service, status }),
    request: () => api.setServiceStatus(ids, status),
    failure: `${nameServices(ids)} did not ${running ? "start" : "stop"}`,
  });
  if (done) toast({ title: `${nameServices(ids)} ${running ? "started" : "stopped"}`, tone: "success" });
}

export function restartServices(ids: readonly string[]) {
  void toast
    .promise(api.setServiceStatus(ids, "running"), {
      pending: `Restarting ${nameServices(ids)}`,
      success: `${nameServices(ids)} restarted`,
      error: `${nameServices(ids)} did not restart`,
    })
    .catch(() => undefined);
}

export function deleteServices(ids: readonly string[]) {
  return removeWithUndo("services", {
    ids,
    title: `${nameServices(ids)} deleted`,
    description: "The backups stay.",
    failure: `${nameServices(ids)} was not deleted`,
    remove: () => api.deleteServices(ids),
    restore: api.restoreServices,
  });
}

export async function deleteServiceWithBackups(id: string) {
  await api.deleteServiceWithBackups(id);
  removeItems("services", [id]);
  removeItems(
    "backups",
    getItems("backups").flatMap((backup) => (backup.serviceId === id ? [backup.id] : [])),
  );
  toast({ title: `${id} and its backups deleted` });
}
