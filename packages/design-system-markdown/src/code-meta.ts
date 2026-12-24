export interface CodeMeta {
  /** File name or other title. */
  title?: string;
  /** Numbers of the marked lines, from 1, in ascending order. */
  highlightLines?: number[];
}

/** No code block has more lines, and wrong ranges must not fill the memory. */
const MAX_LINE = 10_000;

/** Reads the text after the language of a Markdown code block, such as `title="app.ts" {1,4-6}`. */
export function parseCodeMeta(meta: string | null | undefined): CodeMeta {
  const title = /(?:^|\s)title=(?:"([^"]*)"|'([^']*)')/u.exec(meta ?? "");
  const ranges = /(?:^|\s)\{([\d,\s-]+)\}/u.exec(meta ?? "")?.[1]?.split(",") ?? [];
  const sorted = ranges
    .map((range) => {
      const [first = 0, last = first] = range.split("-").map(Number);
      return { first, last };
    })
    .filter(({ first }) => first > 0)
    .sort((left, right) => left.first - right.first);
  const highlightLines: number[] = [];
  let line = 1;
  // Ranges can overlap, but each line is in the list only one time.
  for (const { first, last } of sorted) {
    for (line = Math.max(line, first); line <= Math.min(last, MAX_LINE); line += 1) highlightLines.push(line);
  }
  const text = title?.[1] ?? title?.[2];
  return { ...(text ? { title: text } : {}), ...(highlightLines.length > 0 ? { highlightLines } : {}) };
}
