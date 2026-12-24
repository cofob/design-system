import { toast } from "@cofob/design-system-react";
import { api, uploadBackup, wait } from "../api";
import { navigate } from "../router";
import type { Backup } from "../types";
import { load, putItems, removeWithUndo } from "./store";

export function createBackup(serviceId: string) {
  const task = api.createBackup(serviceId, "manual").then((backup) => putItems("backups", [backup]));
  void toast
    .promise(task, {
      pending: `Backing up ${serviceId}`,
      success: {
        title: `Backup of ${serviceId} created`,
        action: { label: "Open", onClick: () => navigate(`/backups?service=${serviceId}`) },
      },
      error: `No backup of ${serviceId}`,
    })
    .catch(() => undefined);
}

export async function importBackup(serviceId: string, file: File, onProgress: (progress: number) => void) {
  putItems("backups", [await uploadBackup(serviceId, file, onProgress)]);
  onProgress(100);
}

async function follow(started: Backup) {
  let backup = started;
  while (backup.restore) {
    await wait(400);
    try {
      backup = await api.getBackup(started.id);
      putItems("backups", [backup]);
    } catch {
      // The restore continues without the browser.
    }
  }
  void load("services");
  void load("notifications");
}

export async function startRestore(id: string, targetId: string) {
  const started = await api.startRestore(id, targetId);
  putItems("backups", [started]);
  void load("services");
  void toast.promise(follow(started), {
    pending: `Restoring ${targetId}`,
    success: `${targetId} restored`,
    error: `${targetId} was not restored`,
  });
}

export function deleteBackup(backup: Backup) {
  return removeWithUndo("backups", {
    ids: [backup.id],
    title: `Backup of ${backup.serviceId} deleted`,
    failure: "The backup was not deleted",
    remove: () => api.deleteBackups([backup.id]),
    restore: api.undeleteBackups,
  });
}
