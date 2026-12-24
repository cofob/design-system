export type LettersId = "qwerty" | "colemak" | "dvorak";

const physical =
  "KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash".split(
    " ",
  );
const letters: Record<LettersId, string> = {
  qwerty: "QWERTYUIOP[ASDFGHJKL;'ZXCVBNM,./",
  colemak: "QWFPGJLUY;[ARSTDHNEIO'ZXCVBKM,./",
  dvorak: "',.PYFGCRL/AOEUIDHTNS-;QJKXBMWVZ",
};
const shifted: Record<string, string> = {
  "1": "!",
  "2": "@",
  "3": "#",
  "4": "$",
  "5": "%",
  "6": "^",
  "7": "&",
  "8": "*",
  "9": "(",
  "0": ")",
  "-": "_",
  "[": "{",
  ";": ":",
  "'": '"',
  ",": "<",
  ".": ">",
  "/": "?",
  "`": "~",
};
const fixed: Record<string, string> = {
  Backquote: "`",
  Minus: "-",
  Tab: "Tab",
  CapsLock: "Esc",
  ShiftLeft: "Shift",
  ShiftRight: "Shift",
  MetaLeft: "Super",
  ControlLeft: "Ctrl",
  AltLeft: "Alt",
  Space: "Space",
  Enter: "Enter",
  Backspace: "Bksp",
  AltRight: "Fn",
  Delete: "Del",
};

export interface Legend {
  main: string;
  shift?: string;
}

export function getLegend(code: string, id: LettersId): Legend {
  const index = physical.indexOf(code);
  const main = index >= 0 ? letters[id][index] : (fixed[code] ?? code.replace("Digit", ""));
  return { main, shift: shifted[main] };
}

/** Name of the key in `keymap.toml`. */
export function getKeymapName(code: string, id: LettersId) {
  return getLegend(code, id).main.toLowerCase();
}
