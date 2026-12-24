import { createCommandPaletteController, matchesCommand } from "@cofob/design-system-css";
import type { SearchEntry } from "../pages/search.json";

let index: Promise<SearchEntry[]> | undefined;

/** The index is loaded with the first search. After an error, the next search tries again. */
function loadIndex(url: string) {
  index ??= fetch(url)
    .then((response) => {
      if (!response.ok) throw new Error(`Status ${response.status}`);
      return response.json() as Promise<SearchEntry[]>;
    })
    .catch((error: unknown) => {
      index = undefined;
      throw error;
    });
  return index;
}

/** The text around the first word of the query. */
function excerpt(text: string, query: string) {
  const word = query.trim().split(/\s+/)[0].toLowerCase();
  const position = Math.max(0, text.toLowerCase().indexOf(word));
  // Starts with a whole word.
  const start = position < 30 ? 0 : text.indexOf(" ", position - 30) + 1;
  return `${start > 0 ? "…" : ""}${text.slice(start, start + 90)}${start + 90 < text.length ? "…" : ""}`;
}

const inHeading = (label: string, query: string) => label.toLowerCase().includes(query.trim().toLowerCase());

export function startSearch() {
  const dialog = document.querySelector<HTMLDialogElement>("#search");
  if (!dialog) return;
  createCommandPaletteController(dialog, {
    async search(query) {
      const entries = await loadIndex(dialog.dataset.index ?? "");
      const commands = entries
        .map((entry) => ({
          id: entry.href,
          label: `${entry.page}: ${entry.heading}`,
          description: entry.text,
          href: entry.href,
        }))
        .filter((command) => matchesCommand(command, query))
        // Matches in a heading come first.
        .sort((a, b) => Number(inHeading(b.label, query)) - Number(inHeading(a.label, query)))
        .slice(0, 12)
        .map((command) => ({ ...command, description: excerpt(command.description, query) }));
      return [{ id: "sections", label: "Sections", commands }];
    },
  });
}
