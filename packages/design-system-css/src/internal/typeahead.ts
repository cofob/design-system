/**
 * Finds the item that a typeahead query selects, or -1. A repeated character cycles through the items
 * that start with it; a longer query refines the current match before it looks further.
 */
export function findTypeaheadMatch(labels: readonly string[], query: string, current: number): number {
  const normalized = query.toLocaleLowerCase();
  if (!normalized) return -1;
  const repeated = Array.from(normalized).every((character, _, all) => character === all[0]);
  const prefix = repeated ? Array.from(normalized)[0]! : normalized;
  const start = repeated ? current + 1 : Math.max(current, 0);
  for (let offset = 0; offset < labels.length; offset += 1) {
    const index = (start + offset) % labels.length;
    if (labels[index]?.trim().toLocaleLowerCase().startsWith(prefix)) return index;
  }
  return -1;
}
