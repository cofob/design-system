import { createCssVariablesTheme, createHighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

/** The parts of code that have a color, without the ones that look like other text. */
export const codeColors = ["comment", "constant", "function", "keyword", "string"] as const;

export interface ColoredPart {
  /** Positions in UTF-16 units. */
  start: number;
  end: number;
  color: (typeof codeColors)[number];
}

const theme = createCssVariablesTheme({ name: "cf", variablePrefix: "" });
const highlighter = createHighlighterCore({
  engine: createJavaScriptRegexEngine({ forgiving: true }),
  themes: [theme],
  langs: [
    import("shiki/langs/bash.mjs"),
    import("shiki/langs/csharp.mjs"),
    import("shiki/langs/kotlin.mjs"),
    import("shiki/langs/rust.mjs"),
    import("shiki/langs/swift.mjs"),
    import("shiki/langs/toml.mjs"),
    import("shiki/langs/xml.mjs"),
  ],
});

/** Finds the colors that the pages of the showroom give to code. */
export async function readColors(code: string, lang: string): Promise<ColoredPart[]> {
  const parts: ColoredPart[] = [];
  for (const { content, offset, color } of (await highlighter)
    .codeToTokensBase(code, { lang, theme })
    .flat()) {
    const name = color?.match(/token-(\w+)/)?.[1];
    const found = codeColors.find((candidate) => candidate === name);
    const text = content.trim();
    if (!found || text === "") continue;
    const start = offset + content.indexOf(text);
    const last = parts.at(-1);
    // Spaces between two parts have no color to see.
    if (last?.color === found && code.slice(last.end, start).trim() === "") last.end = start + text.length;
    else parts.push({ start, end: start + text.length, color: found });
  }
  return parts;
}
