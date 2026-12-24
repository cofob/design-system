import { isApplePlatform } from "./shortcut.js";

/** Marks of the shortcuts in a MessageComposer with formatting. The keys are written as in `Kbd`. */
export const formattingShortcuts: Readonly<Record<string, string>> = {
  "mod+b": "**",
  "mod+i": "*",
  "mod+shift+x": "~~",
  "mod+shift+m": "`",
};

/**
 * Adds a mark such as `**` on both sides of the selection of a field, or removes it. The person can undo it. It sends
 * an `input` event, so React and Svelte see the change.
 */
export function toggleTextMark(input: HTMLInputElement | HTMLTextAreaElement, mark: string): void {
  const { value } = input;
  let start = input.selectionStart ?? value.length;
  let end = input.selectionEnd ?? value.length;
  // A mark next to a space has no effect in Markdown.
  while (start < end && /\s/u.test(value[start]!)) start += 1;
  while (end > start && /\s/u.test(value[end - 1]!)) end -= 1;
  const text = value.slice(start, end);
  const size = mark.length;
  const symbol = mark[0]!;
  /** Number of the same symbols without a gap, so that `*` does not remove a part of `**`. */
  const run = (from: number, step: number) => {
    let count = 0;
    while (value[from + count * step] === symbol) count += 1;
    return count;
  };
  const has = (count: number) => (symbol === "*" ? count === 3 || count === size : count >= size);
  const outside = has(run(start - 1, -1)) && has(run(end, 1));
  input.focus();
  if (outside) replace(input, start - size, end + size, text, 0);
  else replace(input, start, end, `${mark}${text}${mark}`, size);
}

function replace(
  input: HTMLInputElement | HTMLTextAreaElement,
  start: number,
  end: number,
  text: string,
  inset: number,
): void {
  input.setSelectionRange(start, end);
  // The only way that keeps the undo history of the browser. It also sends the event.
  const inserted = input.ownerDocument.execCommand?.(text ? "insertText" : "delete", false, text) ?? false;
  if (!inserted) {
    input.setRangeText(text, start, end);
    input.dispatchEvent(
      new InputEvent("input", { bubbles: true, composed: true, inputType: "insertText", data: text }),
    );
  }
  input.setSelectionRange(start + inset, start + text.length - inset);
}

/** Handles a key press in a message field with formatting. Returns whether it used the key. */
export function handleFormattingKey(event: KeyboardEvent): boolean {
  const command = isApplePlatform() ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;
  if (!command || event.altKey || event.isComposing) return false;
  const mark = formattingShortcuts[`mod+${event.shiftKey ? "shift+" : ""}${event.key.toLowerCase()}`];
  if (!mark) return false;
  event.preventDefault();
  toggleTextMark(event.target as HTMLTextAreaElement, mark);
  return true;
}
