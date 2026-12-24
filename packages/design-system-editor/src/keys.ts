import { baseKeymap, chainCommands, newlineInCode, setBlockType } from "prosemirror-commands";
import { redo, undo } from "prosemirror-history";
import { undoInputRule } from "prosemirror-inputrules";
import { keymap } from "prosemirror-keymap";
import { liftListItem, sinkListItem, splitListItemKeepMarks } from "prosemirror-schema-list";
import { Plugin, Selection, type Command } from "prosemirror-state";
import { cellAround, goToNextCell, isInTable, nextCell } from "prosemirror-tables";

import { isInside } from "./commands.js";
import { openCodeBlock } from "./input-rules.js";
import type { MarkdownCodec } from "./markdown.js";
import type { RichTextEditorCommand, RichTextEditorCommandOptions } from "./types.js";

/** Shortcuts of the built-in commands, in the form of `aria-keyshortcuts` with `mod`. */
export const SHORTCUTS: Readonly<Partial<Record<RichTextEditorCommand, string>>> = {
  undo: "mod+z",
  redo: "mod+shift+z",
  bold: "mod+b",
  italic: "mod+i",
  strikethrough: "mod+shift+x",
  code: "mod+e",
  link: "mod+k",
  "ordered-list": "mod+shift+7",
  "bullet-list": "mod+shift+8",
  "task-list": "mod+shift+9",
  quote: "mod+shift+b",
  "code-block": "mod+alt+c",
};

/** Converts `mod+shift+d` to the key name of prosemirror-keymap. */
export function toKeyName(shortcut: string): string {
  const parts = shortcut.split("+").map((part) => part.trim());
  const key = parts.pop() ?? "";
  const modifiers = parts.map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1).toLowerCase()}`);
  return [...modifiers, key.length === 1 ? key.toLowerCase() : key].join("-");
}

export interface EditorKeyOptions {
  codec: MarkdownCodec;
  execute: (command: RichTextEditorCommand, options?: RichTextEditorCommandOptions) => boolean;
  focusToolbar: () => boolean;
}

/** Enter goes to the cell below, and from the last row to the text after the table. */
function leaveCell(): Command {
  return (state, dispatch) => {
    if (!isInTable(state)) return false;
    const $cell = cellAround(state.selection.$head);
    if (!$cell) return false;
    if (!dispatch) return true;
    const $below = nextCell($cell, "vert", 1);
    const tr = state.tr;
    if ($below) {
      tr.setSelection(Selection.near(tr.doc.resolve($below.pos + 1)));
    } else {
      const end = $cell.after(-1);
      if (!tr.doc.resolve(end).nodeAfter?.isTextblock) tr.insert(end, state.schema.node("paragraph"));
      tr.setSelection(Selection.near(tr.doc.resolve(end + 1)));
    }
    dispatch(tr.scrollIntoView());
    return true;
  };
}

/** Backspace at the start of a list item or in an empty heading removes the format, not the text. */
function resetBlock(codec: MarkdownCodec): Command {
  const { paragraph, list_item: item } = codec.schema.nodes;
  return (state, dispatch, view) => {
    const { $from, empty } = state.selection;
    if (!empty || $from.parentOffset > 0 || !paragraph) return false;
    if ($from.parent.type !== paragraph && $from.parent.content.size === 0) {
      return setBlockType(paragraph)(state, dispatch, view);
    }
    if (item && $from.depth > 1 && $from.node(-1).type === item && $from.index(-1) === 0) {
      return liftListItem(item)(state, dispatch);
    }
    return false;
  };
}

function toggleTask(codec: MarkdownCodec): Command {
  return (state, dispatch) => {
    const { $from } = state.selection;
    for (let depth = $from.depth; depth > 0; depth -= 1) {
      const node = $from.node(depth);
      if (node.type !== codec.schema.nodes.list_item) continue;
      if (node.attrs.checked === null) return false;
      dispatch?.(
        state.tr.setNodeMarkup($from.before(depth), null, { ...node.attrs, checked: !node.attrs.checked }),
      );
      return true;
    }
    return false;
  };
}

/**
 * Tab moves between table cells and indents list items. Everywhere else, and after Escape, it leaves the editor.
 * It also stays in the text at a list item that cannot move further, so that one more Tab is no surprise.
 */
function createTabKeys(codec: MarkdownCodec): Plugin {
  const { list_item: item, table } = codec.schema.nodes;
  let leaving = false;
  const move = (direction: 1 | -1): Command =>
    chainCommands(
      ...(table ? [goToNextCell(direction)] : []),
      ...(item ? [direction === 1 ? sinkListItem(item) : liftListItem(item)] : []),
      (state) => isInside(state, item),
    );
  const forward = move(1);
  const backward = move(-1);
  return new Plugin({
    props: {
      handleKeyDown(view, event) {
        const { state } = view;
        if (event.key === "Tab" && !event.ctrlKey && !event.metaKey && !event.altKey) {
          if (leaving || !view.editable) return false;
          return (event.shiftKey ? backward : forward)(state, view.dispatch, view);
        }
        if (event.key === "Shift") return false;
        const captured = isInside(state, item) || isInside(state, table);
        if (event.key === "Escape" && !event.isComposing && captured && !leaving) {
          leaving = true;
          // A dialog around the editor stays open. It closes with the next Escape.
          event.preventDefault();
          return true;
        }
        leaving = false;
        return false;
      },
      handleDOMEvents: {
        blur: () => {
          leaving = false;
          return false;
        },
        mousedown: () => {
          leaving = false;
          return false;
        },
      },
    },
  });
}

export function createKeys({ codec, execute, focusToolbar }: EditorKeyOptions): Plugin[] {
  const { schema, formats, headingLevels } = codec;
  const { list_item: item, hard_break: hardBreak, table } = schema.nodes;
  const bindings: Record<string, Command> = {};
  const run =
    (command: RichTextEditorCommand, options?: RichTextEditorCommandOptions): Command =>
    (_state, dispatch) =>
      dispatch ? execute(command, options) : true;

  for (const [command, shortcut] of Object.entries(SHORTCUTS)) {
    const name = command as RichTextEditorCommand;
    if (name === "undo" || name === "redo") continue;
    if (formats.has(name as never)) bindings[toKeyName(shortcut)] = run(name);
  }
  if (formats.has("heading")) {
    bindings["Mod-Alt-0"] = run("paragraph");
    for (const level of headingLevels) bindings[`Mod-Alt-${level}`] = run("heading", { level });
  }

  const enter: Command[] = [];
  if (table) enter.push(leaveCell());
  if (formats.has("code-block")) enter.push(openCodeBlock(schema));
  if (item) {
    enter.push((state, dispatch) => {
      const { $from } = state.selection;
      const checked =
        $from.depth > 1 && $from.node(-1).type === item && $from.node(-1).attrs.checked !== null;
      return splitListItemKeepMarks(item, checked ? { checked: false } : undefined)(state, dispatch);
    });
  }
  if (enter.length > 0) bindings.Enter = chainCommands(...enter);
  bindings["Shift-Enter"] = chainCommands(newlineInCode, (state, dispatch) => {
    if (!hardBreak) return false;
    // Headings and cells have one line in Markdown.
    if (state.selection.$from.parent.type !== schema.nodes.paragraph) return true;
    dispatch?.(state.tr.replaceSelectionWith(hardBreak.create()).scrollIntoView());
    return true;
  });
  bindings["Mod-Enter"] = toggleTask(codec);
  bindings.Backspace = chainCommands(undoInputRule, resetBlock(codec));
  bindings["Alt-F10"] = focusToolbar;

  return [
    keymap(bindings),
    createTabKeys(codec),
    keymap({ "Mod-z": undo, "Mod-Shift-z": redo, "Mod-y": redo }),
    keymap(baseKeymap),
  ];
}
