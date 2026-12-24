/**
 * Where the data comes from. A real page needs only the fetch call. Here, the admin page keeps its incidents in
 * localStorage, and this module adds them to status.json.
 */
const OWN_INCIDENTS = "norrvik-incidents";
const MONITOR_OFF = "norrvik-monitor-off";
const TEN_MINUTES = 600_000;

export function getOwnIncidents() {
  try {
    return JSON.parse(localStorage.getItem(OWN_INCIDENTS)) ?? [];
  } catch {
    return [];
  }
}

export function setOwnIncidents(incidents) {
  localStorage.setItem(OWN_INCIDENTS, JSON.stringify(incidents));
}

export const isMonitorOn = () => localStorage.getItem(MONITOR_OFF) === null;

export function setMonitor(on) {
  if (on) localStorage.removeItem(MONITOR_OFF);
  else localStorage.setItem(MONITOR_OFF, String(Date.now() - TEN_MINUTES));
}

export async function loadStatus(root, signal) {
  const response = await fetch(`${root}status.json`, { signal, cache: "no-cache" });
  if (!response.ok) throw new Error(`status.json returned ${response.status}`);
  const status = await response.json();
  const newestFirst = (a, b) => b.startedAt.localeCompare(a.startedAt);
  return {
    ...status,
    incidents: [...getOwnIncidents(), ...status.incidents].sort(newestFirst),
    updatedAt: new Date(isMonitorOn() ? Date.now() : Number(localStorage.getItem(MONITOR_OFF))).toISOString(),
  };
}

/** Calls the function after a change in another tab. */
export const onOwnChange = (callback) =>
  addEventListener("storage", ({ key }) => {
    if (key === null || key === OWN_INCIDENTS || key === MONITOR_OFF) callback();
  });
