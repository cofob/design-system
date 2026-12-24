import { toast } from "@cofob/design-system-react";
import { useEffect, useSyncExternalStore } from "react";
import { api, errorMessage } from "../api";
import type { Access, Backup, Deployment, Incident, Member, Notification, Service } from "../types";
import { loadSettings, saveSettings, type Settings } from "./settings";

interface Collections {
  services: Service;
  deployments: Deployment;
  members: Member;
  backups: Backup;
  incidents: Incident;
  notifications: Notification;
}
export type CollectionName = keyof Collections;

type Resources = { [Name in CollectionName]: Collections[Name][] } & { access: Access };
type ResourceName = keyof Resources;

/** Data from the server. After a failed reload, `data` keeps the old value. */
export interface Resource<Data> {
  data?: Data;
  loading: boolean;
  error?: string;
}

type State = { [Name in ResourceName]: Resource<Resources[Name]> } & { settings: Settings };

const requests: { [Name in ResourceName]: () => Promise<Resources[Name]> } = {
  services: api.getServices,
  deployments: api.getDeployments,
  members: api.getMembers,
  access: api.getAccess,
  backups: api.getBackups,
  incidents: api.getIncidents,
  notifications: api.getNotifications,
};

const idle = { loading: false };
let state: State = {
  services: idle,
  deployments: idle,
  members: idle,
  access: idle,
  backups: idle,
  incidents: idle,
  notifications: idle,
  settings: loadSettings(),
};
const listeners = new Set<() => void>();

function setState(changes: Partial<State>) {
  state = { ...state, ...changes };
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const setResource = <Name extends ResourceName>(name: Name, resource: State[Name]) =>
  setState({ [name]: resource } as Partial<State>);

export const useSettings = () => useSyncExternalStore(subscribe, () => state.settings);

export function updateSettings(changes: Partial<Settings>) {
  const settings = { ...state.settings, ...changes };
  saveSettings(settings);
  setState({ settings });
}

/** Number of local changes to each resource. A reload that started before a change has old data. */
const changes = new Map<ResourceName, number>();
const countChange = (name: ResourceName) => changes.set(name, (changes.get(name) ?? 0) + 1);

export async function load<Name extends ResourceName>(name: Name): Promise<void> {
  const before = changes.get(name);
  setResource(name, { ...state[name], loading: true });
  try {
    const data = await requests[name]();
    if (changes.get(name) !== before) return load(name);
    setResource(name, { data, loading: false } as State[Name]);
  } catch (error) {
    setResource(name, { ...state[name], loading: false, error: errorMessage(error) });
  }
}

/** Reads a resource and loads it when it is used for the first time. */
export function useResource<Name extends ResourceName>(name: Name): State[Name] {
  useEffect(() => {
    const { data, loading, error } = state[name];
    if (!data && !loading && !error) void load(name);
  }, [name]);
  return useSyncExternalStore(subscribe, () => state[name]);
}

export function getItems<Name extends CollectionName>(name: Name): Collections[Name][] {
  return (state[name].data ?? []) as Collections[Name][];
}

function setItems<Name extends CollectionName>(name: Name, items: Collections[Name][]) {
  countChange(name);
  setResource(name, { ...state[name], data: items } as State[Name]);
}

/** Adds items, or replaces the items with the same ID. */
export function putItems<Name extends CollectionName>(name: Name, items: Collections[Name][]) {
  const ids = new Set(items.map(({ id }) => id));
  setItems(name, [...getItems(name).filter(({ id }) => !ids.has(id)), ...items]);
}

export function removeItems(name: CollectionName, ids: readonly string[]) {
  setItems(name, getItems(name).filter(({ id }) => !ids.includes(id)) as never);
}

interface Change<Name extends CollectionName> {
  ids: readonly string[];
  /** Returns the new item, or undefined to remove it. */
  update: (item: Collections[Name]) => Collections[Name] | undefined;
  request: () => Promise<unknown>;
  /** Title of the message after a failure. */
  failure: string;
}

/**
 * Shows a change at once and sends it. If the request fails, only the changed items go back to their old values.
 * Returns false after a failure.
 */
export async function change<Name extends CollectionName>(
  name: Name,
  { ids, update, request, failure }: Change<Name>,
): Promise<boolean> {
  const before = getItems(name).filter(({ id }) => ids.includes(id));
  setItems(
    name,
    getItems(name).flatMap((item) => (ids.includes(item.id) ? (update(item) ?? []) : [item])),
  );
  try {
    await request();
    countChange(name);
    return true;
  } catch (error) {
    putItems(name, before);
    toast({ title: failure, description: errorMessage(error), tone: "danger" });
    return false;
  }
}

interface Removal<Name extends CollectionName> {
  ids: readonly string[];
  title: string;
  description?: string;
  failure: string;
  remove: () => Promise<unknown>;
  restore: (items: Collections[Name][]) => Promise<unknown>;
}

/** Removes items and shows a message with an undo button for ten seconds. */
export async function removeWithUndo<Name extends CollectionName>(
  name: Name,
  { ids, title, description, failure, remove, restore }: Removal<Name>,
) {
  const removed = getItems(name).filter(({ id }) => ids.includes(id));
  if (!(await change(name, { ids, update: () => undefined, request: remove, failure }))) return;

  const undo = async () => {
    putItems(name, removed);
    try {
      await restore(removed);
      countChange(name);
    } catch (error) {
      removeItems(name, ids);
      toast({ title: "Undo failed", description: errorMessage(error), tone: "danger" });
    }
  };
  toast({
    title,
    ...(description && { description }),
    duration: 10_000,
    action: { label: "Undo", onClick: () => void undo() },
  });
}

export async function changeAccess(access: Access) {
  const before = state.access.data;
  countChange("access");
  setResource("access", { data: access, loading: false });
  try {
    await api.setAccess(access);
  } catch (error) {
    setResource("access", { ...(before && { data: before }), loading: false });
    toast({ title: "The access did not change", description: errorMessage(error), tone: "danger" });
  }
}
