import type { ComponentType, ReactNode, SVGProps } from "react";
import type {
  AnimatedStickerModel as CssAnimatedStickerModel,
  ChatMessageModel,
  ChatModel,
  CaptchaLabels as CssCaptchaLabels,
  CaptchaState as CssCaptchaState,
  LinkModel,
  EmojiPickerItemModel,
  ListboxItemModel,
  MessageSuggestionModel,
  MessageSuggestionsModel,
  PostModel,
  ReactionModel,
  ResolvedTheme as CssResolvedTheme,
  ResponsiveImageModel,
  Size as CssSize,
  ThemePreference as CssThemePreference,
  ToastChanges as CssToastChanges,
  ToastFunction as CssToastFunction,
  ToastInput as CssToastInput,
  ToastPromiseMessages as CssToastPromiseMessages,
  TreeItemModel,
  TerminalCodeEntry as CssTerminalCodeEntry,
  Tone as CssTone,
} from "@cofob/design-system-css";

export type ThemePreference = CssThemePreference;
export type ResolvedTheme = CssResolvedTheme;
export type Size = CssSize;
export type Tone = CssTone;
export type CaptchaState = CssCaptchaState;
export type CaptchaLabels = CssCaptchaLabels;
export type AnimatedStickerModel = CssAnimatedStickerModel;
export type { ChatMessageModel, ChatModel, LinkModel, PostModel, ResponsiveImageModel };
export type TerminalCodeEntry = CssTerminalCodeEntry;

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type SurfaceVariant =
  | "default"
  | "elevated"
  | "outlined"
  | "interactive"
  /** @deprecated Use `default`. */
  | "plain"
  /** @deprecated Use `elevated`. */
  | "raised"
  /** @deprecated Use `default`. */
  | "muted";
export type LucideIcon = ComponentType<SVGProps<SVGSVGElement>>;

export type LinkItem = LinkModel;

export type ImageSource = ResponsiveImageModel;

export type PostSummary = PostModel;

/** React composition override for the portable chat message model. */
export interface ChatMessage extends Omit<ChatMessageModel, "id" | "author" | "body"> {
  id: string;
  author: string;
  body?: ReactNode;
}

export interface MenuItem {
  id: string;
  label: string;
  href?: string;
  disabled?: boolean;
  destructive?: boolean;
  icon?: ReactNode;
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
}

export interface AccordionItem {
  id: string;
  heading: string;
  disabled?: boolean;
}

export interface PaginationItem {
  page: number;
  href?: string;
  label?: string;
}

export interface FooterGroup {
  title: string;
  links: readonly LinkItem[];
}

export interface IconContent {
  icon?: LucideIcon;
  iconNode?: ReactNode;
}

/** React composition override for portable toast descriptions. */
export interface ToastInput extends Omit<CssToastInput, "description"> {
  description?: ReactNode;
}

export interface ToastRecord extends Required<Pick<ToastInput, "id" | "title" | "tone">> {
  description?: ReactNode;
  duration: number;
  action?: CssToastInput["action"];
  pending?: boolean;
}

export type { FileUploadLabels, FileUploadState, FormErrors } from "@cofob/design-system-css";
export type { Density, DensityProps } from "@cofob/design-system-css";
export type { TableSort, TableSortDirection } from "@cofob/design-system-css";
export type { ChatMessageStatus, ChatThreadLabels } from "@cofob/design-system-css";
export type ToastChanges = CssToastChanges<ToastInput>;
export type ToastFunction = CssToastFunction<ToastInput>;
export type ToastPromiseMessages<Value> = CssToastPromiseMessages<Value, ToastInput>;

/** One reaction with its number. */
export interface Reaction extends ReactionModel {
  /** Emoji or picture. */
  icon: ReactNode;
}

/** One emoji or sticker of an EmojiPicker. */
export interface EmojiPickerItem extends EmojiPickerItemModel {
  /** Emoji or picture. */
  icon: ReactNode;
}

/** Items of an EmojiPicker with a title. */
export interface EmojiPickerGroup {
  id: string;
  label: string;
  /** Content next to the title, such as a link to the source. */
  detail?: ReactNode;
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
  description?: ReactNode;
  /** Avatar or icon before the label. */
  leading?: ReactNode;
  trailing?: ReactNode;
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
  icon: ReactNode;
  /** Shows the button also without the pointer or the focus on the row. */
  active?: boolean;
  onSelect: () => void;
}

/** One item of a tree, with the items below it. */
export interface TreeItem extends Omit<TreeItemModel, "children"> {
  children?: readonly TreeItem[];
  icon?: ReactNode;
  /** Small buttons at the end of the row. */
  actions?: readonly TreeAction[];
}

export interface ListboxItem extends Omit<ListboxItemModel, "description" | "meta"> {
  description?: ReactNode;
  /** Short text at the end of the first line, such as a time. The label and the description then stay in one line each. */
  meta?: ReactNode;
  /** Icon, color, or image before the label. */
  leading?: ReactNode;
  /** Number, time, or shortcut at the end of the row. */
  trailing?: ReactNode;
}

export type { TreeMove, TreePlace } from "@cofob/design-system-css";
export type { SplitterSize, SplitterValue } from "@cofob/design-system-css";
export type { MenuPosition } from "@cofob/design-system-css";
