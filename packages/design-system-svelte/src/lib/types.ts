import type { Snippet } from "svelte";
import type {
  AnimatedStickerModel as CssAnimatedStickerModel,
  ChatMessageModel,
  ChatModel,
  CaptchaLabels as CssCaptchaLabels,
  CaptchaState as CssCaptchaState,
  CommandGroupModel,
  CommandModel,
  LinkModel,
  EmojiPickerItemModel,
  ListboxItemModel,
  MessageSuggestionModel,
  MessageSuggestionsModel,
  PostModel,
  ReactionModel,
  ResponsiveImageModel,
  SidebarGroupModel,
  SidebarLinkModel,
  Size as CssSize,
  SplitterPaneModel,
  TableOfContentsItemModel,
  TerminalCodeEntry,
  ThemePreference as CssThemePreference,
  ToastAction,
  ToastChanges as CssToastChanges,
  ToastFunction as CssToastFunction,
  ToastPromiseMessages as CssToastPromiseMessages,
  Tone as CssTone,
  TreeItemModel,
  UptimePeriodModel,
} from "@cofob/design-system-css";

export type { Density, DensityProps } from "@cofob/design-system-css";
export type Size = CssSize;
export type Tone = CssTone;
export type ThemePreference = CssThemePreference;
export type CaptchaState = CssCaptchaState;
export type CaptchaLabels = CssCaptchaLabels;
export type AnimatedStickerModel = CssAnimatedStickerModel;
export type { ChatMessageModel, ChatModel, LinkModel, PostModel, ResponsiveImageModel, TerminalCodeEntry };
export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

export type LinkItem = LinkModel;

export type ImageSource = ResponsiveImageModel;

export type PostSummary = PostModel;

/** Svelte composition override for the portable chat message model. */
export interface ChatMessage extends Omit<ChatMessageModel, "id" | "author" | "body"> {
  id: string;
  author: string;
  /** Text, or a snippet that gets the message. */
  body?: string | Snippet<[ChatMessage]>;
}

export interface MenuItem {
  id: string;
  label: string;
  href?: string;
  disabled?: boolean;
  destructive?: boolean;
  icon?: Snippet;
  /**
   * Shortcut to show, such as `mod+d`. `mod` is Command on Apple platforms and Control elsewhere. The menu does not
   * listen for it.
   */
  shortcut?: string;
  /** Makes the item a checkbox or a radio button. Radio buttons in one group belong together. */
  type?: "checkbox" | "radio";
  /** State of a checkbox or radio item. Change it in `onSelect`. */
  checked?: boolean;
  /** Keeps the menu open after the item is selected. */
  keepOpen?: boolean;
  /** Items of a submenu. The item opens it and does not call `onSelect`. */
  submenu?: readonly (MenuItem | MenuGroup)[];
}

/** Items between separators. */
export interface MenuGroup {
  id: string;
  label?: string;
  items: readonly MenuItem[];
}

export interface TabItem {
  id: string;
  label: string;
  disabled?: boolean;
  content?: string | Snippet;
}

export interface AccordionItem {
  id: string;
  heading: string;
  content?: string | Snippet;
  disabled?: boolean;
}

export interface PaginationItem {
  page: number;
  href?: string;
  label?: string;
}

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface FooterGroup {
  title: string;
  links: readonly LinkItem[];
}

export interface ToastOptions {
  id?: string;
  title?: string;
  tone?: Tone;
  duration?: number;
  actionLabel?: string;
  onAction?: () => void;
}

export interface ToastInput {
  id?: string;
  title: string;
  description?: string | Snippet;
  tone?: Tone;
  duration?: number;
  action?: ToastAction;
  /** A task that runs. Shows a spinner, and the toast stays until an update ends the task. */
  pending?: boolean;
}

export interface ToastRecord extends ToastOptions {
  id: string;
  title: string;
  description?: string | Snippet;
  duration: number;
  pending?: boolean;
  state: "open" | "closed";
  /** The provider that shows the toast. Without it, the first one on the page does. */
  scope?: string;
}

export interface DescriptionListItem {
  id?: string;
  term: string | Snippet;
  /** Quiet text after the term. */
  detail?: string | Snippet;
  description: string | Snippet;
  /** Marks a sum of the other rows. */
  total?: boolean;
}

export interface StatTrend {
  value: string | number;
  direction: "up" | "down" | "flat";
  /** Whether the change is good or bad. It does not depend on the direction. */
  tone?: "neutral" | "success" | "danger";
  /** Replaces the generated text read before the value, for example `Down, favorable`. */
  label?: string;
}

export interface TimelineItem {
  id: string;
  title: string | Snippet;
  /** Visible time. Defaults to `dateTime`. */
  time?: string;
  /** Machine-readable value for `<time datetime>`. */
  dateTime?: string;
  body?: string | Snippet;
  tone?: Tone;
  /** Text read before the title for tones that carry a status. */
  toneLabel?: string;
  /** Decorative marker content. Defaults to a dot or to the status symbol of the tone. */
  marker?: string | Snippet;
}

export interface SegmentedControlOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface CheckboxOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export type TableOfContentsItem = TableOfContentsItemModel;

export interface CommandItem extends CommandModel {
  /** Runs after the palette has closed. Prevent the event to stop navigation for a command with `href`. */
  onSelect?: (event: MouseEvent) => void;
  /** Commands of a nested page. Selecting the command opens the page and does not call `onSelect`. */
  groups?: readonly CommandGroup[];
}

export interface CommandGroup extends Omit<CommandGroupModel, "commands"> {
  commands: readonly CommandItem[];
}

export type { ComboboxLabels, ComboboxOption, TagsInputLabels } from "@cofob/design-system-css";
export type { FileUploadLabels, FileUploadState, FormErrors } from "@cofob/design-system-css";

export interface ToggleGroupItem {
  value: string;
  /** Visible text, or the accessible name when only the icon is visible. */
  label: string;
  icon?: Snippet;
  /** Shortcut such as `mod+d`, for assistive technology and the tooltip. The button does not listen for it. */
  shortcut?: string;
  disabled?: boolean;
}
export type { TableSort, TableSortDirection } from "@cofob/design-system-css";
export type UptimePeriod = UptimePeriodModel;
export interface ListItem {
  id: string;
  title: string | Snippet<[ListItem]>;
  description?: string | Snippet<[ListItem]>;
  /** Icon or avatar before the title. */
  leading?: Snippet<[ListItem]>;
  /** Value, badge, or buttons at the end of the row. */
  trailing?: string | Snippet<[ListItem]>;
  /** Makes the row a link. The title is its name. */
  href?: string;
}
export interface SidebarLink extends SidebarLinkModel {
  /** Decorative icon before the label. */
  icon?: Snippet;
}

export interface SidebarGroup extends Omit<SidebarGroupModel, "links"> {
  links: readonly SidebarLink[];
}
export type { ChatMessageStatus, ChatThreadLabels } from "@cofob/design-system-css";
/** How the visitor copies the code: a click on the code, a button, or a button that shows on hover. */
export type CodeCopyMode = "click" | "button" | "hover";
export type ToastChanges = CssToastChanges<ToastInput>;
export type ToastPromiseMessages<Value> = CssToastPromiseMessages<Value, ToastInput>;
export interface ToastFunction extends CssToastFunction<ToastInput> {
  (message: string, options?: ToastOptions): string;
}

/** One reaction with its number. */
export interface Reaction extends ReactionModel {
  /** Emoji or picture. */
  icon: string | Snippet<[Reaction]>;
}

/** One emoji or sticker of an EmojiPicker. */
export interface EmojiPickerItem extends EmojiPickerItemModel {
  /** Emoji or picture. */
  icon: string | Snippet<[EmojiPickerItem]>;
}

/** Items of an EmojiPicker with a title. */
export interface EmojiPickerGroup {
  id: string;
  label: string;
  /** Content next to the title, such as a link to the source. */
  detail?: string | Snippet;
  items: readonly EmojiPickerItem[];
}

export type {
  AttachmentLabels,
  AttachmentModel as Attachment,
  PollLabels,
  PollOptionModel as PollOption,
  VoiceRecorderLabels,
  VoiceRecording,
} from "@cofob/design-system-css";
export type {
  LineChartCursorMode,
  LineChartPoint,
  LineChartReference,
  LineChartSeries,
  LineChartXFormat,
  LineChartYFormat,
} from "@cofob/design-system-css";
/** One row of a field list. */
export interface FieldListItem {
  /** Stays the same while the row exists. */
  id: string | number;
}

/** What the fields of a row need. */
export interface FieldListRow<Item> {
  /** Position from 0, for the names of the fields. */
  index: number;
  /** Changes some properties of the item. */
  update: (changes: Partial<Item>) => void;
}

/** One suggestion of a MessageComposer. */
export interface MessageSuggestion extends Omit<MessageSuggestionModel, "description"> {
  description?: string | Snippet<[MessageSuggestion]>;
  /** Avatar or icon before the label. */
  leading?: Snippet<[MessageSuggestion]>;
  trailing?: string | Snippet<[MessageSuggestion]>;
}

/** Suggestions for words that start with a sign. */
export type MessageSuggestions = MessageSuggestionsModel<MessageSuggestion>;

export type {
  BoardColumnModel as BoardColumn,
  BoardItemModel as BoardItem,
  BoardLabels,
  BoardMove,
  FieldListLabels,
} from "@cofob/design-system-css";
/** Link to the page before or after the current one. */
export interface PageLink {
  href: string;
  title: string;
  /** Text above the title. */
  label?: string;
}
export type {
  CalendarLabels,
  LogLine,
  LogTone,
  ShortcutMap,
  ShortcutsOptions,
} from "@cofob/design-system-css";
export interface TreeAction {
  id: string;
  /** Accessible name. Name the item, such as Hide wheel. */
  label: string;
  icon: Snippet;
  /** Shows the button also without the pointer or the focus on the row. */
  active?: boolean;
  onSelect: () => void;
}

/** One item of a tree, with the items below it. */
export interface TreeItem extends Omit<TreeItemModel, "children"> {
  children?: readonly TreeItem[];
  icon?: Snippet<[TreeItem]>;
  /** Small buttons at the end of the row. */
  actions?: readonly TreeAction[];
}

export interface ListboxItem extends Omit<ListboxItemModel, "description" | "meta"> {
  description?: string | Snippet<[ListboxItem]>;
  /** Short text at the end of the first line, such as a time. The label and the description then stay in one line each. */
  meta?: string | Snippet<[ListboxItem]>;
  /** Icon, color, or image before the label. */
  leading?: Snippet<[ListboxItem]>;
  /** Number, time, or shortcut at the end of the row. */
  trailing?: string | Snippet<[ListboxItem]>;
}

export type { TreeMove, TreePlace } from "@cofob/design-system-css";
export interface SplitterPane extends SplitterPaneModel {
  content?: string | Snippet;
}
export type { SplitterSize, SplitterValue } from "@cofob/design-system-css";
export type { MenuPosition } from "@cofob/design-system-css";
