export type Size = "sm" | "md" | "lg";

/** Space that a component and its content take. The default is `comfortable`, or the step around the component. */
export type Density = "comfortable" | "compact" | "dense";

/** The parameter of every component with a size. It sets `data-density` on the root element. */
export interface DensityProps {
  density?: Density;
}

export type Tone = "neutral" | "accent" | "info" | "success" | "warning" | "danger";

export type ThemePreference = "light" | "dark" | "system";

export type ResolvedTheme = Exclude<ThemePreference, "system">;

/** Visual-only states exposed by the presentational Captcha component. */
export type CaptchaState = "idle" | "verifying" | "success" | "error";

/** Copy displayed for each visual Captcha state. */
export interface CaptchaLabels {
  idle: string;
  verifying: string;
  success: string;
  error: string;
}

export interface ThemeState {
  preference: ThemePreference;
  resolvedTheme: ResolvedTheme;
}

export interface LinkModel {
  href: string;
  label: string;
  external?: boolean;
  current?: boolean;
}

export interface ResponsiveImageModel {
  src: string;
  alt: string;
  /** JSX-style alias. Portable consumers may use either spelling. */
  srcSet?: string;
  srcset?: string;
  sizes?: string;
  width?: number;
  height?: number;
}

interface AnimatedStickerModelBase {
  src: string;
  width: number;
  height: number;
}

/**
 * Converted animated sticker consumed by AnimatedSticker.
 * Vector animations keep a trusted inline SVG first frame, while video-based
 * stickers reference an optimized WebP first frame.
 */
export type AnimatedStickerModel = AnimatedStickerModelBase &
  ({ skeletonSvg: string; firstFrameSrc?: never } | { skeletonSvg?: never; firstFrameSrc: string });

export interface PostModel {
  slug?: string;
  href: string;
  title: string;
  description?: string;
  excerpt?: string;
  /** Human-readable date label, for example `19 July 2026`. */
  published?: string;
  /** Machine-readable date used by the `<time datetime>` attribute. */
  publishedAt?: string;
  /** Human-readable update date label, for example `20 July 2026`. */
  updated?: string;
  /** Machine-readable update date used by the `<time datetime>` attribute. */
  updatedAt?: string;
  lang?: string;
  readingTime?: string;
  tags?: readonly string[];
  cover?: ResponsiveImageModel;
  image?: ResponsiveImageModel;
}

export interface HighlightPart {
  value: string;
  match: boolean;
}

export interface CodeBlockFile {
  name: string;
  code: string;
  /** Numbers of the marked lines, from 1. */
  highlightLines?: readonly number[];
}
export interface ComboboxOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
  /** Heading above the option. Options with the same heading stand together. */
  group?: string;
}

/** Texts of a field that shows its values as chips. */
export interface ChipLabels {
  /** Accessible name of the button that removes a chip. */
  remove: (label: string) => string;
  /** Announced when a value is added. */
  added: (label: string) => string;
  /** Announced when a value is removed. */
  removed: (label: string) => string;
}

export interface ComboboxLabels extends ChipLabels {
  /** Name of the clear button. The field label follows it. */
  clear: string;
  loading: string;
  loadError: string;
  /** Announced when the text matches options. */
  results: (count: number) => string;
}

export interface TagsInputLabels extends ChipLabels {
  /** Announced when a value is in the field already. */
  duplicate: (label: string) => string;
  /** Error text when the field is full. */
  max: (max: number) => string;
}
/** Error messages by field name. */
export type FormErrors = Readonly<Record<string, string | undefined>>;

/** Upload state of one file. A progress of 100 is a finished upload. */
export interface FileUploadState {
  /** Percentage from 0 to 100. */
  progress?: number;
  /** Message of a failed upload. */
  error?: string;
}

/** Text of FileUpload that is not a parameter of its own. */
export interface FileUploadLabels {
  /** Accessible name of the file list. */
  files: string;
  remove: string;
  retry: string;
  uploaded: string;
  /** Message about files with a wrong type or size. */
  rejected: (count: number) => string;
  /** Message about files above the largest number. */
  limit: string;
}
export type TableSortDirection = "ascending" | "descending";

/** The sorted column of a table. */
export interface TableSort {
  column: string;
  direction: TableSortDirection;
}

/** One page link. Without a label, the link shows the page number. */
export interface PaginationItemModel {
  page: number;
  href?: string;
  label?: string;
}
/** One link in a sidebar. */
export interface SidebarLinkModel extends LinkModel {
  /** Short text after the label, such as a count. */
  badge?: string | number;
}

/** A set of sidebar links. */
export interface SidebarGroupModel {
  id: string;
  label?: string;
  links: readonly SidebarLinkModel[];
  /** The label opens and closes the group. */
  collapsible?: boolean;
  /** Set to false to start closed. A group with the current page always starts open. */
  defaultOpen?: boolean;
}
export type ChatMessageStatus = "sending" | "sent" | "read" | "failed";

/** Texts of a chat thread, for translation. */
export interface ChatThreadLabels {
  sending: string;
  sent: string;
  read: string;
  failed: string;
  /** Button after a failed message. */
  retry: string;
  /** Button that jumps to the first new message. The number follows it. */
  newMessages: string;
  /** Button that goes to the end. */
  latest: string;
  /** Next to the time of a changed message. */
  edited: string;
  /** Checkbox of a message. The author and the time follow it. */
  select: string;
  /** Text for the people who type now. */
  typing: (names: readonly string[]) => string;
}

export interface ChatMessageModel {
  id?: string;
  author?: string;
  body?: string;
  text?: string;
  link?: string;
  linkLabel?: string;
  linkExternal?: boolean;
  /** Visible time. Defaults to the time of `dateTime`. */
  timestamp?: string;
  /** ISO 8601 date and time with an offset, such as `2026-07-19T09:41:00Z`. It adds the date separators. */
  dateTime?: string;
  own?: boolean;
  /** `plain` has no bubble, for a sticker or a photo. `event` is a centered text, such as "Ada joined". */
  variant?: "bubble" | "plain" | "event";
  /** The text was changed after it was sent. */
  edited?: boolean;
  status?: ChatMessageStatus;
  avatar?: ResponsiveImageModel;
}

export interface ChatModel {
  author?: string;
  avatar?: string;
  messages: readonly ChatMessageModel[];
  label?: string;
}

/** A terminal command and its optional captured output. */
export interface TerminalCodeEntry {
  command: string;
  output?: string;
}

/** A terminal color selected from the ANSI palette or an exact RGB value. */
export type TerminalColor =
  { mode: "indexed"; index: number } | { mode: "rgb"; red: number; green: number; blue: number };

/** Underline variants supported by modern terminal SGR sequences. */
export type TerminalUnderlineStyle = "single" | "double" | "curly" | "dotted" | "dashed";

/** Presentation state attached to one terminal output token. */
export interface TerminalTextStyle {
  foreground?: TerminalColor;
  background?: TerminalColor;
  underlineColor?: TerminalColor;
  bold?: boolean;
  dim?: boolean;
  italic?: boolean;
  underline?: TerminalUnderlineStyle;
  inverse?: boolean;
  concealed?: boolean;
  strikethrough?: boolean;
  overline?: boolean;
}

/** One printable terminal output segment and its active presentation state. */
export interface TerminalOutputToken {
  value: string;
  style: TerminalTextStyle;
  href?: string;
}

export type BashTokenKind =
  "plain" | "command" | "option" | "string" | "variable" | "operator" | "comment" | "number";

/** One exact source segment produced by the presentation-only Bash tokenizer. */
export interface BashToken {
  kind: BashTokenKind;
  value: string;
}

export interface Controller {
  destroy(): void;
}

export type DesignSystemRoot = Document | Element | ShadowRoot;

export interface ToastAction {
  label: string;
  onClick(): void;
}

export interface ToastInput {
  id?: string;
  title: string;
  description?: string;
  tone?: Tone;
  /** Time before the toast closes, in milliseconds. 0 keeps it. */
  duration?: number;
  action?: ToastAction;
  /** A task that runs. Shows a spinner, and the toast stays until an update ends the task. */
  pending?: boolean;
}

/** One searchable action or destination in a command palette. */
export interface CommandModel {
  id: string;
  label: string;
  description?: string;
  /** Extra search terms that are not shown. */
  keywords?: readonly string[];
  /** Visible hint for a shortcut that the application handles itself. */
  shortcut?: string;
  href?: string;
  disabled?: boolean;
  /** Commands of a nested page. Selecting the command opens the page and does not run anything. */
  groups?: readonly CommandGroupModel[];
}

/** A labelled set of commands. */
export interface CommandGroupModel {
  id: string;
  label: string;
  commands: readonly CommandModel[];
}

/** One heading link in a table of contents, with its subsections. */
export interface TableOfContentsItemModel {
  /** ID of the heading, without the leading `#`. */
  id: string;
  label: string;
  children?: readonly TableOfContentsItemModel[];
}

/** One reaction and the number of people who chose it. */
export interface ReactionModel {
  id: string;
  /** Name for screen readers, such as "Thumbs up". */
  label: string;
  count: number;
  /** The person chose it. The count includes it. */
  selected?: boolean;
  /** Text at the pointer, such as the names of the people. */
  title?: string;
}

/** One answer of a poll. */
export interface PollOptionModel {
  id: string;
  label: string;
  /** Votes of the other people. The poll adds the vote of the person. */
  votes?: number;
}

/** Texts of a poll, for translation. */
export interface PollLabels {
  vote: string;
  /** Button that opens the poll again. */
  change: string;
  closed: string;
  votes: (count: number) => string;
}

/** One file of an attachment list. */
export interface AttachmentModel {
  id: string;
  name: string;
  /** Size in bytes. */
  size?: number;
  /** URL of a small picture. */
  thumbnail?: string;
  /** Makes the name a link that downloads the file. */
  href?: string;
  /** Upload in percent. */
  progress?: number;
  error?: string;
}

/** Texts of an attachment list, for translation. */
export interface AttachmentLabels {
  remove: (name: string) => string;
  retry: (name: string) => string;
}

/** One emoji or sticker of a picker. */
export interface EmojiPickerItemModel {
  id: string;
  /** Name for screen readers and for the search. */
  label: string;
  /** More words for the search. */
  keywords?: string;
}

/** Texts of a voice recorder, for translation. */
export interface VoiceRecorderLabels {
  /** Name of the recorder. */
  recorder: string;
  /** While the browser asks for the microphone. */
  waiting: string;
  cancel: string;
  send: string;
  /** Without a microphone, or without the permission. */
  unavailable: string;
}

/** A finished recording. */
export interface VoiceRecording {
  blob: Blob;
  /** Length in seconds. */
  duration: number;
  /** Levels from 0 to 1, for the waveform of an AudioPlayer. */
  waveform: number[];
}
/** The texts of a field list. */
export interface FieldListLabels {
  /** Name of a row, with its position from 1. */
  item: (position: number) => string;
  /** Name of the remove button. */
  remove: (label: string) => string;
  /** Announced after a row was removed. */
  removed: (label: string) => string;
}

/** One card of a board. */
export interface BoardItemModel {
  id: string;
  /** Name of the card in its menu and for screen readers. */
  label: string;
  /** Makes the card a link. The label is then the first line of the card. */
  href?: string;
}

/** One column of a board. */
export interface BoardColumnModel<Item extends BoardItemModel = BoardItemModel> {
  id: string;
  label: string;
  items: readonly Item[];
}

/** The place where a card goes. */
export interface BoardMove {
  /** ID of the card. */
  id: string;
  /** ID of the column. */
  column: string;
  /** ID of the card that comes after it, or null for the end of the column. */
  before: string | null;
}

/** The texts of a board. */
export interface BoardLabels {
  /** Name of the button and the menu of a card. */
  move: (label: string) => string;
  up: string;
  down: string;
  /** Menu item that moves the card to another column. */
  to: (column: string) => string;
  /** Announced after a move. */
  moved: (label: string, column: string, position: number, count: number) => string;
}

/** One suggestion of a MessageComposer. */
export interface MessageSuggestionModel {
  id: string;
  label: string;
  description?: string;
  /** The text for the message. Without it, the sign and the label. */
  text?: string;
}

/** Suggestions for words that start with a sign. */
export interface MessageSuggestionsModel<Item = MessageSuggestionModel> {
  /** Start of the word, such as @. */
  sign: string;
  /** Accessible name of the list. */
  label: string;
  /** Finds the items for the text after the sign, which is empty at first. */
  search: (query: string, signal: AbortSignal) => readonly Item[] | Promise<readonly Item[]>;
}
/** One item of a tree, with the items below it. */
export interface TreeItemModel {
  id: string;
  label: string;
  children?: readonly TreeItemModel[];
  disabled?: boolean;
  /** Quieter text, for example for a hidden object. */
  muted?: boolean;
  /** Makes the item a link. The selected link is the current page. */
  href?: string;
}

/** A place next to an item of a tree, or in it as its last child. */
export type TreePlace = "before" | "inside" | "after";

/** Moves items to a place in the tree. An item below another moved item is not in `ids`. */
export interface TreeMove {
  ids: readonly string[];
  /** ID of the item at the new place. */
  target: string;
  place: TreePlace;
}

/** One option of a listbox. */
export interface ListboxItemModel {
  id: string;
  label: string;
  description?: string;
  /** Short text at the end of the first line, such as a time. The label and the description then stay in one line each. */
  meta?: string;
  disabled?: boolean;
  /** Quieter text, for example for a step that was undone. */
  muted?: boolean;
}
