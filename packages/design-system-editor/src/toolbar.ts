import {
  Bold,
  ChevronDown,
  Code,
  Image,
  Italic,
  Link,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  Redo2,
  SquareCode,
  Strikethrough,
  Table,
  TextQuote,
  Undo2,
} from "lucide";

import { resolveRichTextEditorLabels } from "./labels.js";
import { resolveFormats, resolveHeadingLevels } from "./markdown.js";
import type {
  RichTextEditorConfig,
  RichTextEditorIcon,
  RichTextEditorLabels,
  RichTextEditorToolbar,
  RichTextEditorToolbarButton,
  RichTextEditorToolbarItem,
  RichTextFormat,
} from "./types.js";

/** What to draw for one toolbar item. HTML, React, and Svelte render the same model. */
export interface RichTextEditorToolbarControl {
  id: string;
  /** Accessible name and tooltip. */
  label: string;
  icon?: RichTextEditorIcon;
  /** Visible text of a button without an icon, and of the text style menu. */
  text?: string;
  /** A menu button opens a menu, a toggle has a pressed state. */
  kind: "action" | "toggle" | "menu";
}

export const DEFAULT_RICH_TEXT_EDITOR_TOOLBAR: RichTextEditorToolbar = [
  ["undo", "redo"],
  ["heading"],
  ["bold", "italic", "strikethrough", "code", "link"],
  ["bullet-list", "ordered-list", "task-list"],
  ["quote", "code-block", "table", "image", "separator"],
];

export const chevronIcon = ChevronDown as RichTextEditorIcon;

type BuiltInItem = RichTextFormat | "undo" | "redo";

const builtInItems: Record<
  BuiltInItem,
  { label: keyof RichTextEditorLabels; icon?: unknown; kind: RichTextEditorToolbarControl["kind"] }
> = {
  undo: { label: "undo", icon: Undo2, kind: "action" },
  redo: { label: "redo", icon: Redo2, kind: "action" },
  heading: { label: "heading", kind: "menu" },
  bold: { label: "bold", icon: Bold, kind: "toggle" },
  italic: { label: "italic", icon: Italic, kind: "toggle" },
  strikethrough: { label: "strikethrough", icon: Strikethrough, kind: "toggle" },
  code: { label: "code", icon: Code, kind: "toggle" },
  link: { label: "link", icon: Link, kind: "toggle" },
  "bullet-list": { label: "bulletList", icon: List, kind: "toggle" },
  "ordered-list": { label: "orderedList", icon: ListOrdered, kind: "toggle" },
  "task-list": { label: "taskList", icon: ListChecks, kind: "toggle" },
  quote: { label: "quote", icon: TextQuote, kind: "toggle" },
  "code-block": { label: "codeBlock", icon: SquareCode, kind: "toggle" },
  table: { label: "table", icon: Table, kind: "menu" },
  image: { label: "image", icon: Image, kind: "action" },
  separator: { label: "separator", icon: Minus, kind: "action" },
};

const isGroup = (
  entry: RichTextEditorToolbarItem | readonly RichTextEditorToolbarItem[],
): entry is readonly RichTextEditorToolbarItem[] => Array.isArray(entry);

/** Lists the buttons of the application in a toolbar. */
export function customToolbarButtons(
  toolbar: RichTextEditorConfig["toolbar"],
): readonly RichTextEditorToolbarButton[] {
  return (toolbar || [])
    .flatMap((entry) => (isGroup(entry) ? entry : [entry]))
    .filter((item) => typeof item === "object");
}

/** Resolves the toolbar groups to draw. Items of formats that are not allowed are left out. */
export function resolveRichTextEditorToolbar({
  formats,
  headingLevels,
  toolbar = DEFAULT_RICH_TEXT_EDITOR_TOOLBAR,
  labels: labelOverrides,
}: RichTextEditorConfig = {}): RichTextEditorToolbarControl[][] {
  if (toolbar === false) return [];
  const labels = resolveRichTextEditorLabels(labelOverrides);
  const allowed = resolveFormats(formats);
  if (resolveHeadingLevels(headingLevels).length === 0) allowed.delete("heading");

  const groups: RichTextEditorToolbarItem[][] = [];
  let open = false;
  for (const entry of toolbar) {
    if (isGroup(entry)) groups.push([...entry]);
    else if (open) groups.at(-1)?.push(entry);
    else groups.push([entry]);
    open = !isGroup(entry);
  }

  return groups
    .map((group) =>
      group.flatMap((item): RichTextEditorToolbarControl[] => {
        if (typeof item === "object") {
          return [
            {
              id: item.id,
              label: item.label,
              ...(item.icon ? { icon: item.icon } : { text: item.label }),
              kind: item.isActive ? "toggle" : "action",
            },
          ];
        }
        if (item !== "undo" && item !== "redo" && !allowed.has(item)) return [];
        const { label, icon, kind } = builtInItems[item];
        return [
          {
            id: item,
            label: item === "heading" ? `${labels.heading}: ${labels.paragraph}` : labels[label],
            ...(icon ? { icon: icon as RichTextEditorIcon } : { text: labels.paragraph }),
            kind,
          },
        ];
      }),
    )
    .filter((group) => group.length > 0);
}

const svgNamespace = "http://www.w3.org/2000/svg";

export function createIcon(document: Document, icon: RichTextEditorIcon): HTMLSpanElement {
  const svg = document.createElementNS(svgNamespace, "svg");
  const attributes = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  };
  for (const [name, value] of Object.entries(attributes)) svg.setAttribute(name, value);
  for (const [name, values] of icon) {
    const element = document.createElementNS(svgNamespace, name);
    for (const [attribute, value] of Object.entries(values)) {
      if (value !== undefined) element.setAttribute(attribute, String(value));
    }
    svg.append(element);
  }
  const wrapper = document.createElement("span");
  wrapper.className = "cf-icon";
  wrapper.setAttribute("aria-hidden", "true");
  wrapper.append(svg);
  return wrapper;
}

/** Creates the toolbar for HTML pages. React and Svelte render the same elements on the server. */
export function createToolbar(
  document: Document,
  groups: readonly (readonly RichTextEditorToolbarControl[])[],
  label: string,
): HTMLElement {
  const toolbar = document.createElement("div");
  toolbar.className = "cf-rich-text-editor__toolbar";
  toolbar.setAttribute("role", "toolbar");
  toolbar.setAttribute("aria-label", label);
  toolbar.setAttribute("data-cf-rich-text-editor-toolbar", "");
  for (const group of groups) {
    const container = document.createElement("div");
    container.className = "cf-rich-text-editor__group";
    for (const control of group) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = control.text === undefined ? "cf-icon-button" : "cf-button";
      button.dataset.variant = "ghost";
      button.dataset.size = "sm";
      button.setAttribute("data-cf-rich-text-editor-item", control.id);
      button.setAttribute("aria-label", control.label);
      button.title = control.label;
      if (control.kind === "toggle") button.setAttribute("aria-pressed", "false");
      if (control.kind === "menu") button.setAttribute("aria-haspopup", "menu");
      if (control.icon) button.append(createIcon(document, control.icon));
      if (control.text !== undefined) {
        const text = document.createElement("span");
        text.textContent = control.text;
        button.append(text);
      }
      if (control.kind === "menu") button.append(createIcon(document, chevronIcon));
      container.append(button);
    }
    toolbar.append(container);
  }
  return toolbar;
}
