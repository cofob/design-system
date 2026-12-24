import type { RichTextEditorLabels } from "./types.js";

export const DEFAULT_RICH_TEXT_EDITOR_LABELS: Readonly<RichTextEditorLabels> = Object.freeze({
  toolbar: "Formatting",
  undo: "Undo",
  redo: "Redo",
  heading: "Text style",
  paragraph: "Text",
  headingLevel: "Heading {level}",
  bold: "Bold",
  italic: "Italic",
  strikethrough: "Strikethrough",
  code: "Code",
  link: "Link",
  bulletList: "Bulleted list",
  orderedList: "Numbered list",
  taskList: "Task list",
  quote: "Quote",
  codeBlock: "Code block",
  table: "Table",
  image: "Image",
  separator: "Separator",
  url: "URL",
  imageAlt: "Alternative text",
  apply: "Apply",
  remove: "Remove",
  open: "Open",
  upload: "Upload",
  invalidUrl: "Enter a valid URL.",
  insertTable: "Insert table",
  addRowBefore: "Add row above",
  addRowAfter: "Add row below",
  addColumnBefore: "Add column before",
  addColumnAfter: "Add column after",
  deleteRow: "Delete row",
  deleteColumn: "Delete column",
  deleteTable: "Delete table",
  task: "Task",
  uploading: "Uploading {name}",
  uploadError: "{name} was not uploaded.",
  counter: "{count} of {max} characters",
  tooLong: "Use at most {max} characters.",
  help: "Press Escape, then Tab to leave the editor.",
});

export function resolveRichTextEditorLabels(
  labels: Partial<RichTextEditorLabels> = {},
): RichTextEditorLabels {
  const given = Object.entries(labels).filter(([, text]) => text !== undefined);
  return { ...DEFAULT_RICH_TEXT_EDITOR_LABELS, ...Object.fromEntries(given) };
}

export function fillLabel(label: string, values: Readonly<Record<string, string | number>>): string {
  return label.replaceAll(/\{(\w+)\}/gu, (match, name: string) => String(values[name] ?? match));
}
