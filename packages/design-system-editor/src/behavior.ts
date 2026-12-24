import { Fragment, Slice, type Node as ProseMirrorNode, type Schema } from "prosemirror-model";
import { Plugin, PluginKey, type EditorState, type Transaction } from "prosemirror-state";
import { Decoration, DecorationSet, type NodeView } from "prosemirror-view";
import { isInTable } from "prosemirror-tables";

import type { MarkdownCodec } from "./markdown.js";

/** Shows text while the document is one empty paragraph. */
export function createPlaceholder(getText: () => string): Plugin {
  return new Plugin({
    props: {
      decorations(state) {
        const text = getText();
        const first = state.doc.firstChild;
        if (!text || state.doc.childCount !== 1 || first?.type.name !== "paragraph" || first.childCount > 0)
          return null;
        return DecorationSet.create(state.doc, [
          Decoration.node(0, first.nodeSize, { "data-placeholder": text }),
        ]);
      },
    },
  });
}

const blocksWithoutExit = new Set(["code_block", "table", "horizontal_rule", "definition"]);

/** Adds the paragraph after a last block that has no text to write in, so that the user can write there. */
export function withTrailingParagraph(document: ProseMirrorNode): ProseMirrorNode {
  const { paragraph } = document.type.schema.nodes;
  if (!paragraph || !blocksWithoutExit.has(document.lastChild?.type.name ?? "")) return document;
  return document.copy(document.content.addToEnd(paragraph.create()));
}

/** Markdown tables have one header row, one alignment for each column, and no merged cells. */
function normalizeTable(tr: Transaction, table: ProseMirrorNode, position: number): void {
  const { table_header: header, table_cell: cell } = table.type.schema.nodes;
  const alignment = table.firstChild?.children.map((child) => child.attrs.align as string | null) ?? [];
  table.forEach((row, rowOffset, rowIndex) => {
    row.forEach((node, cellOffset, column) => {
      const type = rowIndex === 0 ? header : cell;
      const align = alignment[column] ?? null;
      if (!type || (node.type === type && node.attrs.align === align)) return;
      tr.setNodeMarkup(position + rowOffset + cellOffset + 2, type, { ...node.attrs, align });
    });
  });
}

export function createStructure(schema: Schema): Plugin {
  return new Plugin({
    appendTransaction(transactions, _oldState, state) {
      if (!transactions.some((transaction) => transaction.docChanged)) return null;
      const tr = state.tr;
      if (schema.nodes.table) {
        state.doc.descendants((node, position) => {
          if (node.type === schema.nodes.table) normalizeTable(tr, node, position);
          return !node.isTextblock;
        });
      }
      if (withTrailingParagraph(tr.doc) !== tr.doc && schema.nodes.paragraph) {
        tr.insert(tr.doc.content.size, schema.nodes.paragraph.create());
      }
      return tr.docChanged ? tr : null;
    },
  });
}

type OverlayAction =
  | { add: { id: object; decoration: Decoration } }
  | { remove: object }
  /** Puts uploads back to a position. An insertion there moves them behind the new content. */
  | { hold: { ids: readonly object[]; position: number } };

const overlayKey = new PluginKey<DecorationSet>("cf-rich-text-overlay");

/** Holds upload placeholders and the visible selection while a form is open. */
export function createOverlay(): Plugin {
  return new Plugin<DecorationSet>({
    key: overlayKey,
    state: {
      init: () => DecorationSet.empty,
      apply(tr, decorations) {
        const next = decorations.map(tr.mapping, tr.doc);
        const action = tr.getMeta(overlayKey) as OverlayAction | undefined;
        if (!action) return next;
        if ("add" in action) return next.add(tr.doc, [action.add.decoration]);
        if ("remove" in action) return next.remove(findOverlay(next, action.remove));
        const { ids, position } = action.hold;
        const held = ids.flatMap((id) => findOverlay(next, id));
        const moved = held.map(({ spec }) => {
          const { id, key } = spec as { id: object; key: string };
          return uploadWidget(id, position, key);
        });
        return next.remove(held).add(tr.doc, moved);
      },
    },
    props: { decorations: (state) => overlayKey.getState(state) },
  });
}

function findOverlay(decorations: DecorationSet, id: object): Decoration[] {
  return decorations.find(undefined, undefined, (spec) => (spec as { id?: object }).id === id);
}

export function overlayPosition(state: EditorState, id: object): number | null {
  const decorations = overlayKey.getState(state);
  return decorations ? (findOverlay(decorations, id)[0]?.from ?? null) : null;
}

export function addSelectionOverlay(state: EditorState, id: object): Transaction {
  const { from, to } = state.selection;
  const decoration = Decoration.inline(from, to, { class: "cf-rich-text-editor__selection" }, { id });
  return state.tr.setMeta(overlayKey, { add: { id, decoration } } satisfies OverlayAction);
}

function uploadWidget(id: object, position: number, name: string): Decoration {
  return Decoration.widget(
    position,
    (view) => {
      const element = view.dom.ownerDocument.createElement("span");
      element.className = "cf-rich-text-editor__upload";
      const spinner = view.dom.ownerDocument.createElement("span");
      spinner.className = "cf-button__spinner";
      spinner.setAttribute("aria-hidden", "true");
      element.append(spinner, name);
      return element;
    },
    { id, key: name },
  );
}

export function addUploadOverlay(
  state: EditorState,
  id: object,
  position: number,
  name: string,
): Transaction {
  const decoration = uploadWidget(id, position, name);
  return state.tr.setMeta(overlayKey, { add: { id, decoration } } satisfies OverlayAction);
}

/** The position for an image: here, or after the blocks that cannot contain one, such as a code block. */
export function imagePosition(document: ProseMirrorNode, position: number): number {
  const { image, paragraph } = document.type.schema.nodes;
  const $position = document.resolve(position);
  for (let depth = $position.depth; depth >= 0; depth -= 1) {
    const node = $position.node(depth);
    const index = depth === $position.depth ? $position.index() : $position.indexAfter(depth);
    const type = node.inlineContent ? image : paragraph;
    if (type && node.canReplaceWith(index, index, type)) {
      return depth === $position.depth ? position : $position.after(depth + 1);
    }
  }
  return document.content.size;
}

/** Inserts an uploaded image. `waiting` are the uploads that belong before it. */
export function insertUpload(
  state: EditorState,
  target: number,
  image: ProseMirrorNode,
  waiting: readonly object[],
): Transaction {
  const position = imagePosition(state.doc, target);
  const inline = state.doc.resolve(position).parent.inlineContent;
  const content = inline ? image : state.schema.node("paragraph", null, image);
  const ids = waiting.filter((id) => overlayPosition(state, id) === target);
  return state.tr
    .replaceWith(position, position, content)
    .setMeta(overlayKey, { hold: { ids, position } } satisfies OverlayAction);
}

export function removeOverlay(state: EditorState, id: object): Transaction {
  return state.tr.setMeta(overlayKey, { remove: id } satisfies OverlayAction);
}

/** Opens the outer paragraphs, so that pasted text continues the paragraph at the cursor. */
export function sliceOf(document: ProseMirrorNode): Slice {
  const open = (node: ProseMirrorNode | null) => (node?.type.name === "paragraph" ? 1 : 0);
  return new Slice(document.content, open(document.firstChild), open(document.lastChild));
}

/** Whether the slice is one table or a part of one. prosemirror-tables pastes it cell by cell. */
export function isTableSlice({ content }: Slice): boolean {
  const role = content.firstChild?.type.spec.tableRole as string | undefined;
  return role !== undefined && (role !== "table" || content.childCount === 1);
}

/** Table cells hold one line, so blocks become inline content with spaces between them. */
export function flattenForCell(state: EditorState, slice: Slice): Slice | null {
  const { schema } = state;
  if (!schema.nodes.table || !isInTable(state) || slice.content.firstChild?.isInline) return null;
  const inline: ProseMirrorNode[] = [];
  slice.content.descendants((node) => {
    if (node.isBlock && (node.isTextblock || node.isLeaf) && inline.length > 0) inline.push(schema.text(" "));
    if (node.type.name === "hard_break") inline.push(schema.text(" "));
    else if (node.type.name === "horizontal_rule") inline.push(schema.text("---"));
    else if (node.isBlock && node.isLeaf) inline.push(schema.text(node.textContent.replaceAll(/\s+/gu, " ")));
    else if (node.isInline) inline.push(node);
    return !node.isInline;
  });
  return new Slice(Fragment.from(inline), 0, 0);
}

/** Reads pasted Markdown. Text inside a sentence keeps the spaces around it, which Markdown ignores. */
export function parsePastedText(codec: MarkdownCodec, text: string): Slice {
  const document = codec.parse(text, { keepLines: true });
  const only = document.childCount === 1 ? document.firstChild : null;
  if (only?.type.name !== "paragraph" || only.childCount === 0) return sliceOf(document);
  const spaces = [/^[ \t]+/u, /[ \t]+$/u].map((pattern) => {
    const space = pattern.exec(text)?.[0];
    return space ? Fragment.from(codec.schema.text(space)) : Fragment.empty;
  });
  const content = (spaces[0] ?? Fragment.empty).append(only.content).append(spaces[1] ?? Fragment.empty);
  return new Slice(Fragment.from(only.copy(content)), 1, 1);
}

/** Draws a task item with a checkbox that the user can press. */
export class TaskItemView implements NodeView {
  readonly dom: HTMLElement;
  readonly contentDOM: HTMLElement;
  private readonly checkbox: HTMLInputElement;
  private node: ProseMirrorNode;

  constructor(
    node: ProseMirrorNode,
    document: Document,
    private readonly fallbackLabel: string,
    editable: boolean,
    onChange: (checked: boolean) => void,
  ) {
    this.node = node;
    this.dom = document.createElement("li");
    this.dom.className = "cf-rich-text-editor__task";
    this.checkbox = document.createElement("input");
    this.checkbox.type = "checkbox";
    this.checkbox.className = "cf-checkbox";
    this.checkbox.contentEditable = "false";
    // The keyboard changes it with Mod+Enter in the text. The Tab key stays free for the list.
    this.checkbox.tabIndex = -1;
    this.checkbox.disabled = !editable;
    this.checkbox.addEventListener("change", () => onChange(this.checkbox.checked));
    this.contentDOM = document.createElement("div");
    this.dom.append(this.checkbox, this.contentDOM);
    this.sync();
  }

  private sync(): void {
    this.checkbox.checked = Boolean(this.node.attrs.checked);
    this.checkbox.setAttribute("aria-label", this.node.firstChild?.textContent || this.fallbackLabel);
  }

  update(node: ProseMirrorNode): boolean {
    if (node.type !== this.node.type || node.attrs.checked === null) return false;
    this.node = node;
    this.sync();
    return true;
  }

  stopEvent(event: Event): boolean {
    return event.target === this.checkbox;
  }

  ignoreMutation(mutation: { type: string; target: Node }): boolean {
    return mutation.type !== "selection" && !this.contentDOM.contains(mutation.target);
  }
}
