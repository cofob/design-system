import type { Area, Task, TaskStatus } from "./types";

export const columns: { status: TaskStatus; label: string }[] = [
  { status: "todo", label: "To do" },
  { status: "doing", label: "In progress" },
  { status: "done", label: "Done" },
];

export const areas: { id: Area; label: string }[] = [
  { id: "hardware", label: "Hardware" },
  { id: "firmware", label: "Firmware" },
  { id: "website", label: "Website" },
  { id: "field", label: "Field tests" },
];

export const statusLabel = (status: TaskStatus) =>
  columns.find((column) => column.status === status)?.label ?? "";
export const areaLabel = (area: Area) => areas.find(({ id }) => id === area)?.label ?? "";

export function checklistProgress({ checklist }: Task) {
  return { done: checklist.filter((item) => item.done).length, total: checklist.length };
}
