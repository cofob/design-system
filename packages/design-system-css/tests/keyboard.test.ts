import { describe, expect, it } from "vitest";
import { getKeyboardLabel } from "../src/index.js";

describe("getKeyboardLabel", () => {
  it("reads symbols and abbreviations as words", () => {
    expect(getKeyboardLabel(["⌘", "⇧", "P"])).toBe("Command Shift P");
    expect(getKeyboardLabel(["Ctrl", "+"])).toBe("Control Plus");
    expect(getKeyboardLabel(["Esc"])).toBe("Escape");
  });

  it("reads only separators that contain words", () => {
    expect(getKeyboardLabel(["Ctrl", "K"], " / ")).toBe("Control K");
    expect(getKeyboardLabel(["G", "I"], "then")).toBe("G then I");
  });

  it("keeps unknown keys, including names of object members", () => {
    expect(getKeyboardLabel(["F5", "constructor"])).toBe("F5 constructor");
    expect(getKeyboardLabel([])).toBe("");
  });
});
