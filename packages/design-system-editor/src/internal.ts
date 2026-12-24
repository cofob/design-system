import type { RichTextEditorOptions, RichTextEditorToolbar, RichTextEditorToolbarButton } from "./types.js";
import { customToolbarButtons } from "./toolbar.js";

export function cx(...values: unknown[]): string {
  const classes: string[] = [];
  const append = (value: unknown): void => {
    if (typeof value === "string" || typeof value === "number") {
      if (value) classes.push(String(value));
    } else if (Array.isArray(value)) {
      value.forEach(append);
    } else if (value && typeof value === "object") {
      for (const [name, enabled] of Object.entries(value)) if (enabled) classes.push(name);
    }
  };
  values.forEach(append);
  return classes.join(" ");
}

/** The options that need a new editor when they change. Equal inline objects and new functions do not. */
export function structureOf(options: RichTextEditorOptions): string {
  const { formats, headingLevels, linkProtocols, toolbar, labels, pasteMarkdown, onImageUpload } = options;
  return JSON.stringify(
    { formats, headingLevels, linkProtocols, toolbar, labels, pasteMarkdown, onImageUpload },
    (_key, value: unknown) => (typeof value === "function" ? "function" : value),
  );
}

/** Keeps the editor when a render creates new functions: each call uses the functions of the last render. */
export function withLatestCallbacks(
  options: RichTextEditorOptions,
  latest: () => RichTextEditorOptions,
): RichTextEditorOptions {
  const find = (id: string) => customToolbarButtons(latest().toolbar).find((button) => button.id === id);
  const wrap = (button: RichTextEditorToolbarButton): RichTextEditorToolbarButton => ({
    ...button,
    run: (editor) => find(button.id)?.run(editor),
    ...(button.isActive ? { isActive: (editor) => find(button.id)?.isActive?.(editor) ?? false } : {}),
    ...(button.isEnabled ? { isEnabled: (editor) => find(button.id)?.isEnabled?.(editor) ?? true } : {}),
  });
  const { toolbar, onImageUpload, ...rest } = options;
  const wrapped = toolbar
    ? (toolbar.map((entry) =>
        Array.isArray(entry)
          ? entry.map((item: RichTextEditorToolbar[number]) =>
              typeof item === "object" ? wrap(item as RichTextEditorToolbarButton) : item,
            )
          : typeof entry === "object"
            ? wrap(entry as RichTextEditorToolbarButton)
            : entry,
      ) as RichTextEditorToolbar)
    : toolbar;
  return {
    ...rest,
    ...(wrapped === undefined ? {} : { toolbar: wrapped }),
    ...(onImageUpload
      ? {
          onImageUpload: (file, context) => {
            const upload = latest().onImageUpload;
            return upload ? upload(file, context) : Promise.reject(new Error("Uploads are not available"));
          },
        }
      : {}),
  };
}
