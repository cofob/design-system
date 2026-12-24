import { createHighlighterCore, hastToHtml } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import dark from "shiki/themes/github-dark-default.mjs";
import light from "shiki/themes/github-light-default.mjs";
import type { LiveFramework } from "./types";

const languages = {
  native: () => import("shiki/langs/html.mjs"),
  react: () => import("shiki/langs/tsx.mjs"),
  svelte: () => import("shiki/langs/svelte.mjs"),
};
const names = { native: "html", react: "tsx", svelte: "svelte" };
const highlighter = createHighlighterCore({
  engine: createJavaScriptRegexEngine({ forgiving: true }),
  langs: [],
  themes: [light, dark],
});

type State = NonNullable<ReturnType<Awaited<typeof highlighter>["getLastGrammarState"]>>;

interface Line {
  text: string;
  html: string;
  /** Grammar state after the line, which the next line starts with. */
  state: State;
}

const isSameState = (left: State | undefined, right: State | undefined): boolean =>
  left === right ||
  (left !== undefined &&
    right !== undefined &&
    left.themes.every((theme) => {
      const stack = left.getInternalStack(theme);
      const other = right.getInternalStack(theme);
      return stack !== undefined && other !== undefined && stack.equals(other);
    }));

/**
 * Returns a function that gives the HTML of each line, the same as in CodeBlock.astro. It keeps the result of
 * the last call and reads only the lines that a change affects.
 */
export async function loadHighlighter(framework: LiveFramework): Promise<(code: string) => string[]> {
  const { codeToHast, getLastGrammarState, loadLanguage } = await highlighter;
  await loadLanguage(languages[framework]);
  let last: Line[] = [];

  const readLine = (text: string, grammarState: State | undefined): Line => {
    const hast = codeToHast(text, {
      defaultColor: false,
      lang: names[framework],
      // The same order as in CodeBlock.astro gives the same HTML.
      themes: { light: "github-light-default", dark: "github-dark-default" },
      ...(grammarState ? { grammarState } : {}),
    });
    return {
      html: hastToHtml(hast).replace(/^<pre[^>]*><code>|<\/code><\/pre>$/g, ""),
      state: getLastGrammarState(hast)!,
      text,
    };
  };

  return (code) => {
    const texts = code.split("\n");
    const lines: Line[] = [];
    const moved = last.length - texts.length;
    let state: State | undefined;
    for (const [index, text] of texts.entries()) {
      // The same line is at the same distance from the start or from the end.
      const known = [index, index + moved].find(
        (position) => last[position]?.text === text && isSameState(last[position - 1]?.state, state),
      );
      const line = known === undefined ? readLine(text, state) : last[known]!;
      lines.push(line);
      state = line.state;
    }
    last = lines;
    return lines.map(({ html }) => html);
  };
}
