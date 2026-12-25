// The format of docs.json. A field with "?" is not in the file if it has no value.

/** The file of one package. */
export interface NativeDocs {
  /** Goes up if an app for the older format cannot read the file. */
  version: 1;
  /** The name of the design system. */
  title: string;
  /** One sentence for the start page. */
  description: Span[];
  /** The address of the site, without "/" at the end. */
  site: string;
  installation: Block[];
  rules: Block[];
  accessibility: Block[];
  foundations: {
    /** The names of the colors of a theme. */
    colors: TokenGroup[];
    /** The names of the sizes, which follow the density. */
    sizes: TokenGroup[];
  };
  /** The example apps in examples/native. Empty if the platform has none yet. */
  examples: ExampleApp[];
  /** All components in the groups and the order of the site, also those that the platform does not have. */
  groups: Group[];
}

/** A part of a text. The whole text is the `text` of all its spans, without anything between them. */
export interface Span {
  text: string;
  /** Show it as `Code`. */
  code?: true;
  /** It is a link to the page of this component. */
  component?: string;
  /** It is a link to this address. A span has `component` or `url`, not both. */
  url?: string;
}

export interface Block {
  kind: "heading" | "paragraph" | "list" | "code";
  /** The text of a heading or a paragraph. */
  content?: Span[];
  /** The items of a list. */
  items?: ListItem[];
  /** The code of a code block. */
  code?: Code;
}

export interface ListItem {
  content: Span[];
  /** A list in the item. */
  items?: ListItem[];
}

export interface Code {
  /** For the header of the code block, such as "swift" or "xaml". */
  language: string;
  text: string;
  /**
   * The colored parts in order, three numbers for each: the start, the end, and the position of the color in
   * [comment, constant, function, keyword, string]. The start and the end count UTF-16 units, as in Swift, Kotlin, and
   * C#. In the file for gpui, they count bytes in UTF-8.
   */
  colors: number[];
}

export interface TokenGroup {
  title: string;
  tokens: Token[];
}

export interface Token {
  /** The name in the package: `textMuted` in Swift and Kotlin, `TextMuted` for Windows, `text_muted` in gpui. */
  name: string;
  /** What the color is for. */
  use?: string;
}

export interface ExampleApp {
  id: string;
  title: string;
  description: string;
  /** The address of the source code. */
  url: string;
}

export interface Group {
  title: string;
  components: Component[];
}

export interface Component {
  name: string;
  /** The name in addresses, such as "icon-button". */
  slug: string;
  description: Span[];
  /** When to use it. */
  use?: Span[];
  /** The components that fit better in other cases. */
  instead?: Alternative[];
  /** One state, or two in the file for Apple, which has "macos" and "ios". */
  states: State[];
  /** The name of the page in the gallery. One page can be for more than one component. */
  page?: string;
  /** The address of the source code of the page. */
  source?: string;
  /** In the order of the site. The titles are the same as in the gallery. */
  examples: Example[];
  /** The public declarations. */
  api?: Code;
}

export interface Alternative {
  /** The name of the other component. */
  component: string;
  /** The case, to read after "for", such as "a whole area that is a link". */
  content: Span[];
}

export interface State {
  platform: "windows" | "macos" | "ios" | "android" | "gpui";
  /** The component is in the package, comes later, or does not come. */
  state: "done" | "planned" | "none";
  /** The names in the package and in the platform. */
  names?: string[];
  /** A difference that a user must know. */
  note?: Span[];
  /** Why the platform does not have it. */
  reason?: Span[];
}

export interface Example {
  title: string;
  /** More than one part for XAML with C#. */
  code: Code[];
}
