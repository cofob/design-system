/** Splits source text into lines that keep their line breaks, so the lines together are the unchanged text. */
export function splitCodeLines(code: string): string[] {
  return code.match(/[^\n]*\n|[^\n]+$/g) ?? [];
}
