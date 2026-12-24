import { lift, setBlockType, toggleMark, wrapIn } from "prosemirror-commands";
import { redo, undo } from "prosemirror-history";
import type {
  Attrs,
  MarkType,
  Node as ProseMirrorNode,
  NodeType,
  ResolvedPos,
  Schema,
} from "prosemirror-model";
import { liftListItem, wrapInList } from "prosemirror-schema-list";
import {
  Selection,
  TextSelection,
  type Command,
  type EditorState,
  type Transaction,
} from "prosemirror-state";
import {
  addColumnAfter,
  addColumnBefore,
  addRowAfter,
  addRowBefore,
  deleteColumn,
  deleteRow,
  deleteTable,
  isInTable,
} from "prosemirror-tables";
import { liftTarget } from "prosemirror-transform";

import type { RichTextEditorCommand, RichTextEditorCommandOptions, RichTextHeadingLevel } from "./types.js";
import { completeLinkUrl, encodeUrl, isSafeImageUrl } from "./url.js";

type ListKind = "bullet-list" | "ordered-list" | "task-list";

const markNames: Partial<Record<RichTextEditorCommand, string>> = {
  bold: "strong",
  italic: "em",
  strikethrough: "strikethrough",
  code: "code",
  link: "link",
};

const tableCommands: Partial<Record<RichTextEditorCommand, Command>> = {
  "add-row-before": addRowBefore,
  "add-row-after": addRowAfter,
  "add-column-before": addColumnBefore,
  "add-column-after": addColumnAfter,
  "delete-row": deleteRow,
  "delete-column": deleteColumn,
  "delete-table": deleteTable,
};

function ancestorDepth($position: ResolvedPos, match: (node: ProseMirrorNode) => boolean): number | null {
  for (let depth = $position.depth; depth > 0; depth -= 1) if (match($position.node(depth))) return depth;
  return null;
}

export function isInside(state: EditorState, type: NodeType | undefined): boolean {
  return Boolean(type && ancestorDepth(state.selection.$from, (node) => node.type === type) !== null);
}

interface LinkRange {
  from: number;
  to: number;
  href: string;
  title: string;
}

/** The full range of the link at a position. */
export function linkRange(state: EditorState, type: MarkType): LinkRange | null {
  const { $from, $to, empty } = state.selection;
  const { parent } = $from;
  const start = $from.start();
  let range: LinkRange | null = null;
  parent.forEach((node, offset) => {
    const mark = type.isInSet(node.marks);
    const from = start + offset;
    const to = from + node.nodeSize;
    if (!mark) return;
    if (range && range.to === from && range.href === mark.attrs.href) range.to = to;
    else if (!range || range.to < $from.pos) {
      range = { from, to, href: mark.attrs.href as string, title: mark.attrs.title as string };
    }
  });
  const found = range as LinkRange | null;
  if (!found) return null;
  const inside = empty
    ? found.from <= $from.pos && $from.pos <= found.to
    : found.from <= $from.pos && $to.pos <= found.to;
  return inside ? found : null;
}

function markActive(state: EditorState, type: MarkType): boolean {
  const { from, to, empty, $from } = state.selection;
  if (empty) return Boolean(type.isInSet(state.storedMarks ?? $from.marks()));
  let marked = false;
  let missing = false;
  state.doc.nodesBetween(from, to, (node) => {
    if (!node.isText) return;
    if (type.isInSet(node.marks)) marked = true;
    else if (/\S/u.test(node.text ?? "")) missing = true;
  });
  return marked && !missing;
}

/** The kind of the innermost list around the selection. */
function currentList(state: EditorState): { kind: ListKind; pos: number; node: ProseMirrorNode } | null {
  const { $from } = state.selection;
  const depth = ancestorDepth($from, (node) => node.type.name === "list_item");
  if (depth === null) return null;
  const node = $from.node(depth - 1);
  const kind =
    $from.node(depth).attrs.checked !== null
      ? "task-list"
      : node.type.name === "ordered_list"
        ? "ordered-list"
        : "bullet-list";
  return { kind, pos: $from.before(depth - 1), node };
}

function listAttributes(node: ProseMirrorNode, type: NodeType): Attrs {
  return { tight: node.attrs.tight as boolean, ...(type.name === "ordered_list" ? { order: 1 } : {}) };
}

function toggleList(schema: Schema, kind: ListKind): Command {
  const item = schema.nodes.list_item;
  const type = kind === "ordered-list" ? schema.nodes.ordered_list : schema.nodes.bullet_list;
  const checked = kind === "task-list" ? false : null;
  if (!item || !type) return () => false;

  const setItems = (tr: Transaction, pos: number) => {
    const list = tr.doc.nodeAt(pos);
    list?.forEach((child, offset) => {
      if ((child.attrs.checked === null) !== (checked === null)) {
        tr.setNodeMarkup(pos + 1 + offset, null, { ...child.attrs, checked });
      }
    });
  };

  return (state, dispatch) => {
    const list = currentList(state);
    if (list?.kind === kind) return liftListItem(item)(state, dispatch);
    if (list) {
      if (dispatch) {
        const tr = state.tr;
        if (list.node.type !== type) tr.setNodeMarkup(list.pos, type, listAttributes(list.node, type));
        setItems(tr, list.pos);
        dispatch(tr.scrollIntoView());
      }
      return true;
    }
    return wrapInList(type)(
      state,
      dispatch &&
        ((tr) => {
          const { $from } = tr.selection;
          const depth = ancestorDepth($from, (node) => node.type === type);
          if (depth !== null) setItems(tr, $from.before(depth));
          dispatch(tr);
        }),
    );
  };
}

function toggleQuote(type: NodeType): Command {
  return (state, dispatch) => {
    const { $from, $to } = state.selection;
    const range = $from.blockRange($to, (node) => node.type === type);
    if (!range) return wrapIn(type)(state, dispatch);
    const target = liftTarget(range);
    if (target === null) return lift(state, dispatch);
    dispatch?.(state.tr.lift(range, target).scrollIntoView());
    return true;
  };
}

function toggleBlock(schema: Schema, type: NodeType, attributes: Attrs | null, active: boolean): Command {
  const { paragraph } = schema.nodes;
  return active && paragraph ? setBlockType(paragraph) : setBlockType(type, attributes);
}

/** Finds a node that a transaction inserted. */
function positionOf(document: ProseMirrorNode, node: ProseMirrorNode): number | null {
  let position: number | null = null;
  document.descendants((child, pos) => {
    if (child === node) position = pos;
    return position === null;
  });
  return position;
}

function insertTable(schema: Schema): Command {
  return (state, dispatch) => {
    const { table, table_row: row, table_cell: cell, table_header: header } = schema.nodes;
    if (!table || !row || !cell || !header || isInTable(state)) return false;
    const cells = (type: NodeType) => Array.from({ length: 3 }, () => type.create());
    const node = table.create(null, [
      row.create(null, cells(header)),
      row.create(null, cells(cell)),
      row.create(null, cells(cell)),
    ]);
    if (dispatch) {
      const tr = state.tr.replaceSelectionWith(node);
      const position = positionOf(tr.doc, node);
      if (position !== null) tr.setSelection(TextSelection.near(tr.doc.resolve(position + 3)));
      dispatch(tr.scrollIntoView());
    }
    return true;
  };
}

function insertSeparator(type: NodeType): Command {
  return (state, dispatch) => {
    if (isInTable(state)) return false;
    if (dispatch) {
      const node = type.create();
      const tr = state.tr.replaceSelectionWith(node);
      const position = positionOf(tr.doc, node);
      if (position !== null) {
        const after = position + node.nodeSize;
        if (!Selection.findFrom(tr.doc.resolve(after), 1, true)) {
          tr.insert(after, state.schema.node("paragraph"));
        }
        tr.setSelection(Selection.near(tr.doc.resolve(after), 1));
      }
      dispatch(tr.scrollIntoView());
    }
    return true;
  };
}

/** Sets the link on the selection or on the link at the cursor. Inserts the URL if there is no text. */
export function setLink(type: MarkType, href: string): Command {
  return (state, dispatch) => {
    const { from, to, empty, $from } = state.selection;
    if (!$from.parent.type.allowsMarkType(type)) return false;
    if (dispatch) {
      const tr = state.tr;
      const range = linkRange(state, type);
      const mark = type.create({ href, title: range?.title ?? "" });
      if (range || !empty) {
        const start = range?.from ?? from;
        const end = range?.to ?? to;
        tr.removeMark(start, end, type).addMark(start, end, mark);
      } else {
        tr.replaceSelectionWith(state.schema.text(href, mark.addToSet($from.marks())), false);
        tr.removeStoredMark(type);
      }
      dispatch(tr.scrollIntoView());
    }
    return true;
  };
}

export function removeLink(type: MarkType): Command {
  return (state, dispatch) => {
    const range = linkRange(state, type) ?? state.selection;
    if (!state.doc.rangeHasMark(range.from, range.to, type)) return false;
    dispatch?.(state.tr.removeMark(range.from, range.to, type));
    return true;
  };
}

function insertImage(schema: Schema, src: string, alt: string): Command {
  return (state, dispatch) => {
    const type = schema.nodes.image;
    const { $from } = state.selection;
    const index = $from.index();
    const selected = "node" in state.selection ? (state.selection.node as ProseMirrorNode) : null;
    const title = selected?.type === type ? (selected?.attrs.title as string) : "";
    if (!type || !$from.parent.inlineContent || !$from.parent.canReplaceWith(index, index, type))
      return false;
    dispatch?.(
      state.tr.replaceSelectionWith(type.create({ src: encodeUrl(src), alt, title })).scrollIntoView(),
    );
    return true;
  };
}

/** Returns the ProseMirror command, or null if the format is not allowed. */
export function resolveCommand(
  schema: Schema,
  name: RichTextEditorCommand,
  options: RichTextEditorCommandOptions = {},
  linkProtocols?: readonly string[],
): Command | null {
  const { nodes, marks } = schema;
  if (name === "undo") return undo;
  if (name === "redo") return redo;
  if (name === "paragraph") return nodes.paragraph ? setBlockType(nodes.paragraph) : null;
  const tableCommand = tableCommands[name];
  if (tableCommand) {
    if (!nodes.table) return null;
    return (state, dispatch) => isInTable(state) && tableCommand(state, dispatch);
  }
  if (name === "link") {
    if (!marks.link) return null;
    if (options.href === undefined) {
      const link = marks.link;
      return (state) => state.selection.$from.parent.type.allowsMarkType(link);
    }
    if (options.href === "") return removeLink(marks.link);
    const href = completeLinkUrl(options.href, linkProtocols);
    return href === null ? () => false : setLink(marks.link, href);
  }
  const mark = marks[markNames[name] ?? ""];
  if (mark) return toggleMark(mark, null, { removeWhenPresent: false });
  switch (name) {
    case "heading": {
      const { heading } = nodes;
      if (!heading) return null;
      const level = options.level ?? (heading.spec.attrs?.level?.default as RichTextHeadingLevel);
      return (state, dispatch) =>
        toggleBlock(schema, heading, { level }, isActive(state, "heading", { level }))(state, dispatch);
    }
    case "code-block": {
      const { code_block: codeBlock } = nodes;
      if (!codeBlock) return null;
      return (state, dispatch) =>
        toggleBlock(schema, codeBlock, null, isInside(state, codeBlock))(state, dispatch);
    }
    case "quote":
      return nodes.blockquote ? toggleQuote(nodes.blockquote) : null;
    case "bullet-list":
    case "ordered-list":
    case "task-list":
      return toggleList(schema, name);
    case "table":
      return nodes.table ? insertTable(schema) : null;
    case "separator":
      return nodes.horizontal_rule ? insertSeparator(nodes.horizontal_rule) : null;
    case "image":
      if (!nodes.image) return null;
      if (options.src !== undefined && !isSafeImageUrl(options.src)) return () => false;
      return insertImage(schema, options.src ?? "", options.alt ?? "");
    default:
      return null;
  }
}

export function isActive(
  state: EditorState,
  name: RichTextEditorCommand,
  options: RichTextEditorCommandOptions = {},
): boolean {
  const { nodes, marks } = state.schema;
  const { $from } = state.selection;
  if (name === "link") {
    return Boolean(marks.link && (linkRange(state, marks.link) || markActive(state, marks.link)));
  }
  const mark = marks[markNames[name] ?? ""];
  if (mark) return markActive(state, mark);
  switch (name) {
    case "heading":
      return (
        Boolean(nodes.heading) &&
        $from.parent.type === nodes.heading &&
        (options.level === undefined || $from.parent.attrs.level === options.level)
      );
    case "paragraph":
      return $from.parent.type === nodes.paragraph;
    case "code-block":
      return isInside(state, nodes.code_block);
    case "quote":
      return isInside(state, nodes.blockquote);
    case "table":
      return Boolean(nodes.table) && isInTable(state);
    case "bullet-list":
    case "ordered-list":
    case "task-list":
      return currentList(state)?.kind === name;
    default:
      return false;
  }
}
