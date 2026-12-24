const KEY_NAMES: Readonly<Record<string, string>> = {
  "⌘": "Command",
  "⌥": "Option",
  "⇧": "Shift",
  "⌃": "Control",
  "⏎": "Enter",
  "↵": "Enter",
  "↩": "Return",
  "⌫": "Backspace",
  "⌦": "Delete",
  "⎋": "Escape",
  "⇥": "Tab",
  "⇪": "Caps Lock",
  "␣": "Space",
  "↑": "Up Arrow",
  "↓": "Down Arrow",
  "←": "Left Arrow",
  "→": "Right Arrow",
  "+": "Plus",
  "-": "Minus",
  "/": "Slash",
  "\\": "Backslash",
  ".": "Period",
  ",": "Comma",
  "?": "Question Mark",
  "`": "Backtick",
  "[": "Left Bracket",
  "]": "Right Bracket",
  ";": "Semicolon",
  "'": "Quote",
  "=": "Equals",
  cmd: "Command",
  ctrl: "Control",
  esc: "Escape",
  del: "Delete",
  ins: "Insert",
  pgup: "Page Up",
  pgdn: "Page Down",
};

/**
 * Builds the text that assistive technology reads for a key combination. Symbols and abbreviations
 * become words. A separator is read only when it contains letters, for example `then` in a sequence.
 */
export function getKeyboardLabel(keys: readonly string[], separator = "+"): string {
  const joiner = /\p{L}/u.test(separator) ? ` ${separator.trim()} ` : " ";
  return keys
    .map((key) => {
      const name = key.toLowerCase();
      return Object.hasOwn(KEY_NAMES, name) ? KEY_NAMES[name] : key;
    })
    .join(joiner);
}
