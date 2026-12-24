import { splitCodeLines } from "@cofob/design-system-css";
import type { MarkdownCodeToken, MarkdownLabels } from "./types.js";
import { element, type ViewElement } from "./view.js";

export type CopyState = "idle" | "copied" | "error";

export const defaultLabels: MarkdownLabels = {
  copy: "Copy",
  copied: "Copied",
  copyError: "Try again",
  code: "Code",
  table: "Table",
  taskDone: "Completed",
  taskOpen: "Not completed",
  newTab: "opens in a new tab",
  headingLink: "Link to",
  footnotes: "Footnotes",
  footnote: "Footnote",
  footnoteBack: "Back to reference",
};

/** Plain data, so that a React server component can pass it to the client. */
export interface CodeBlockModel {
  code: string;
  language: string | undefined;
  tokens: readonly MarkdownCodeToken[] | undefined;
  /** Text in the place of the language, such as a file name. */
  title?: string | undefined;
  /** Numbers of the marked lines, from 1. */
  highlightLines?: readonly number[] | undefined;
  copyable: boolean;
  showLanguage: boolean;
  labels: Pick<MarkdownLabels, "copy" | "copied" | "copyError" | "code">;
}

function tokenView(token: MarkdownCodeToken): string | ViewElement {
  if (!token.kind && !token.className && !token.style) return token.value;
  return element(
    "span",
    {
      class: token.kind ? ["cf-syntax-token", token.className].filter(Boolean).join(" ") : token.className,
      "data-token": token.kind,
    },
    [token.value],
    token.style ? { style: token.style } : {},
  );
}

/** One element for each line. A token over several lines becomes several tokens. */
function lineViews(tokens: readonly MarkdownCodeToken[], highlightLines: readonly number[]): ViewElement[] {
  const lines: (string | ViewElement)[][] = [[]];
  for (const token of tokens) {
    for (const value of splitCodeLines(token.value)) {
      lines.at(-1)!.push(tokenView({ ...token, value }));
      if (value.endsWith("\n")) lines.push([]);
    }
  }
  if (lines.at(-1)!.length === 0) lines.pop();
  const highlighted = new Set(highlightLines);
  return lines.map((children, index) => lineView(children, highlighted.has(index + 1)));
}

const lineView = (children: readonly (string | ViewElement)[], highlighted: boolean): ViewElement =>
  element(
    "span",
    { class: "cf-code-block__line", "data-highlighted": highlighted ? "true" : undefined },
    children,
  );

/** The markup of the CodeBlock component. */
export function codeBlockView(model: CodeBlockModel, state: CopyState = "idle"): ViewElement {
  const { code, language, tokens, title, highlightLines, copyable, showLanguage, labels } = model;
  // A default label has a longer text for screen readers. A custom label is its own text.
  const describe = (name: "copy" | "copied" | "copyError", text: string) =>
    labels[name] === defaultLabels[name] ? text : labels[name];
  const names = {
    idle: describe("copy", title ? `Copy ${title}` : `Copy${language ? ` ${language}` : ""} code`),
    copied: describe("copied", "Code copied to clipboard"),
    error: describe("copyError", "Could not copy code. Try again"),
  };
  const messages = {
    idle: "",
    copied: describe("copied", "Copied to clipboard."),
    error: describe("copyError", "Could not copy to clipboard."),
  };
  const visible = { idle: labels.copy, copied: labels.copied, error: labels.copyError };
  const displaysLanguage = !title && Boolean(language) && showLanguage;
  const parts = tokens ?? [{ value: code }];

  const toolbar = element("div", { class: "cf-code-block__toolbar" }, [
    title
      ? element("span", { class: "cf-code-block__title" }, [title])
      : displaysLanguage
        ? element("span", { class: "cf-code-block__language" }, [language ?? ""])
        : element("span"),
    ...(copyable
      ? [
          element(
            "button",
            {
              type: "button",
              class: "cf-code-copy",
              "data-cf-copy-button": "",
              "data-copied-label": labels.copied,
              "data-copy-error-label": labels.copyError,
              "data-copied-aria-label": names.copied,
              "data-copy-error-aria-label": names.error,
              "data-copied-message": messages.copied,
              "data-copy-error-message": messages.error,
              "data-copy-state": state,
              "aria-label": names[state],
            },
            [element("span", { "data-cf-copy-label": "" }, [visible[state]])],
            { copy: true },
          ),
        ]
      : []),
  ]);

  return element(
    "div",
    {
      class: "cf-code-block",
      "data-language": language,
      "data-copyable": copyable ? "true" : undefined,
      "data-cf-copy-scope": "",
    },
    [
      ...(title || displaysLanguage || copyable ? [toolbar] : []),
      element(
        "pre",
        {
          class: "cf-code-block__pre",
          role: "group",
          "aria-label": title ? title : language ? `${language} ${labels.code.toLowerCase()}` : labels.code,
          tabindex: "0",
        },
        [
          element(
            "code",
            { "data-cf-copy-source": "" },
            highlightLines?.length ? lineViews(parts, highlightLines) : parts.map(tokenView),
          ),
          element("span", { class: "cf-visually-hidden", "aria-live": "polite", "data-cf-copy-status": "" }, [
            messages[state],
          ]),
        ],
      ),
    ],
  );
}
