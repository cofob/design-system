import { read, write } from "./storage";

const KEY = "relay-docs-version";

const isNewer = (version: string, selected: string) =>
  version.localeCompare(selected, "en", { numeric: true }) > 0;

function show(selected: string, latest: string) {
  const note = document.querySelector<HTMLElement>("#version-note");
  if (note) {
    note.hidden = selected === latest;
    note.querySelector("[data-selected-version]")!.textContent = selected;
  }
  for (const label of document.querySelectorAll<HTMLElement>("[data-since]")) {
    const { since = "" } = label.dataset;
    const missing = isNewer(since, selected);
    label.dataset.tone = missing ? "warning" : "neutral";
    label.textContent = missing ? `Not in ${selected}` : `Added in ${since}`;
  }
}

/** Marks everything that the selected version does not have. */
export function startVersions() {
  const select = document.querySelector<HTMLSelectElement>("#version");
  const { latest } = document.documentElement.dataset;
  if (!select || !latest) return;
  const saved = read(KEY);
  if ([...select.options].some(({ value }) => value === saved)) select.value = saved!;
  show(select.value, latest);
  select.addEventListener("change", () => {
    write(KEY, select.value);
    show(select.value, latest);
  });
}
