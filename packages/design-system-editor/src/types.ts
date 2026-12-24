import type { EditorView } from "prosemirror-view";

/** Formats in the order of the default toolbar. Paragraphs, line breaks, undo, and redo are always available. */
export const RICH_TEXT_FORMATS = [
  "heading",
  "bold",
  "italic",
  "strikethrough",
  "code",
  "link",
  "bullet-list",
  "ordered-list",
  "task-list",
  "quote",
  "code-block",
  "table",
  "image",
  "separator",
] as const;

export type RichTextFormat = (typeof RICH_TEXT_FORMATS)[number];

export type RichTextHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** SVG elements as `[name, attributes]` pairs on a 24 × 24 grid. The icons of the `lucide` package have this form. */
export type RichTextEditorIcon = readonly (readonly [
  name: string,
  attributes: Readonly<Record<string, string | number | undefined>>,
])[];

/** A button that the application adds to the toolbar. */
export interface RichTextEditorToolbarButton {
  id: string;
  /** Accessible name. It is also the visible text when there is no icon. */
  label: string;
  icon?: RichTextEditorIcon;
  /** Key binding, such as `mod+shift+d`. mod is Command on Apple devices and Control on others. */
  shortcut?: string;
  run: (editor: RichTextEditorController) => void;
  /** Makes the button a toggle and returns its state. */
  isActive?: (editor: RichTextEditorController) => boolean;
  isEnabled?: (editor: RichTextEditorController) => boolean;
}

export type RichTextEditorToolbarItem = RichTextFormat | "undo" | "redo" | RichTextEditorToolbarButton;

/** Toolbar items in order. Items in a nested array are a group. */
export type RichTextEditorToolbar = readonly (
  RichTextEditorToolbarItem | readonly RichTextEditorToolbarItem[]
)[];

export type RichTextTableCommand =
  | "add-row-before"
  | "add-row-after"
  | "add-column-before"
  | "add-column-after"
  | "delete-row"
  | "delete-column"
  | "delete-table";

export type RichTextEditorCommand = RichTextFormat | "paragraph" | "undo" | "redo" | RichTextTableCommand;

export interface RichTextEditorCommandOptions {
  /** Heading level. */
  level?: RichTextHeadingLevel;
  /** URL for `link`. Without it, the command opens the link form. */
  href?: string;
  /** URL for `image`. Without it, the command opens the image form. */
  src?: string;
  /** Alternative text for `image`. */
  alt?: string;
}

/** Texts of the editor. `{level}`, `{name}`, `{count}`, and `{max}` are replaced with values. */
export interface RichTextEditorLabels {
  toolbar: string;
  undo: string;
  redo: string;
  heading: string;
  paragraph: string;
  headingLevel: string;
  bold: string;
  italic: string;
  strikethrough: string;
  code: string;
  link: string;
  bulletList: string;
  orderedList: string;
  taskList: string;
  quote: string;
  codeBlock: string;
  table: string;
  image: string;
  separator: string;
  url: string;
  imageAlt: string;
  apply: string;
  remove: string;
  open: string;
  upload: string;
  invalidUrl: string;
  insertTable: string;
  addRowBefore: string;
  addRowAfter: string;
  addColumnBefore: string;
  addColumnAfter: string;
  deleteRow: string;
  deleteColumn: string;
  deleteTable: string;
  task: string;
  uploading: string;
  uploadError: string;
  counter: string;
  tooLong: string;
  help: string;
}

/** The URL of the uploaded image, or the URL with an alternative text. */
export type RichTextImageUploadResult = string | { src: string; alt?: string };

export type RichTextImageUpload = (
  file: File,
  context: { signal: AbortSignal },
) => Promise<RichTextImageUploadResult>;

/** Options that change the document model or the toolbar. A new value needs a new controller. */
export interface RichTextEditorConfig {
  /** Allowed formats. All other formats are removed from the toolbar, shortcuts, values, and pasted content. */
  formats?: readonly RichTextFormat[];
  /** Allowed heading levels. Other levels change to the nearest allowed level. */
  headingLevels?: readonly RichTextHeadingLevel[];
  /** Allowed protocols of links. The default is http, https, mailto, and tel. */
  linkProtocols?: readonly string[];
  /** Toolbar items in order, or false for no toolbar. */
  toolbar?: RichTextEditorToolbar | false;
  labels?: Partial<RichTextEditorLabels>;
}

export interface RichTextEditorOptions extends RichTextEditorConfig {
  /** Converts pasted plain text from Markdown. */
  pasteMarkdown?: boolean;
  /** Called with the Markdown after each change by the user or by a command. */
  onValueChange?: (value: string) => void;
  /** Uploads a pasted, dropped, or selected image file. Without it, images need a URL. */
  onImageUpload?: RichTextImageUpload;
}

export interface RichTextEditorController {
  /** The ProseMirror view, for plugins and commands that this API does not have. */
  readonly view: EditorView;
  /** Returns the Markdown. A value that the user did not edit is returned without a change. */
  getValue(): string;
  /** Returns the content as HTML. It has only the elements and the safe URLs that the editor allows. */
  getHTML(): string;
  /** Replaces the Markdown. It does not call `onValueChange` and it is not an undo step. */
  setValue(markdown: string): void;
  /** Inserts Markdown at the selection. */
  insert(markdown: string): void;
  focus(position?: "start" | "end"): void;
  /** Runs a command. Returns false if it is not possible at the selection. */
  execute(command: RichTextEditorCommand, options?: RichTextEditorCommandOptions): boolean;
  canExecute(command: RichTextEditorCommand, options?: RichTextEditorCommandOptions): boolean;
  /** Whether the selection has the format. */
  isActive(command: RichTextEditorCommand, options?: RichTextEditorCommandOptions): boolean;
  /** Reads the field attributes again. Changes of the textarea attributes are found automatically. */
  refresh(): void;
  /** Removes the editor and shows the textarea with the current Markdown. */
  destroy(): void;
}
