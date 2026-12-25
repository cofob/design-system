# @cofob/design-system-editor

## 0.6.1

### Patch Changes

- 789ea1f: Keep the colors of buttons and other components if the Markdown or editor styles load before `index.css`.

## 0.6.0

### Minor Changes

- The Svelte component needs Svelte 5.20 or newer. Footnotes, comments, and unused link definitions stay in the text, but the editor cannot change them.
- Add the density steps `compact` and `dense`. Set `data-density` on `<html>` or any element, or `density` on a React or Svelte component. The default design does not change. `Density` is the exported type.

  `Table` uses the same steps. Its `data-density` is now on the container, and the controls in a compact table are compact too. Without `density`, a table follows the density around it.

- Add the `RichTextEditor` component for HTML, React, and Svelte. It is a form field that shows formatted text, and reads
  and writes Markdown.
- Button and IconButton can be links with `href`. Checkbox and Switch show an `error`. Table has `verticalAlign`, Meter has `showThresholds`, Slider has `layout="inline"`, Tabs has `scrollable`, and Stack and Inline have `as`. MessageComposer sends a message without text with `allowEmpty` and gives its textarea (`inputRef` in React, `input` in Svelte). Each message of ChatThread has `data-message-id`, and a Svelte `body` snippet gets the message. RichTextEditor has `linkProtocols`. React Section, Heading, Stack, and Inline take a `ref`, and `/static` also exports CodeBlock and TerminalCodeBlock. New custom properties: `--cf-chat-max-width`, `--cf-chat-max-height`, `--cf-slider-label-width`, and `--cf-scrollbar-gutter`.

  The `label` of Table names the table. Its scroll container is a group and not a region. In HTML, set `role="group"` on the container and `aria-label` on both. `className` and `class` of Select go to the control around the select element.

  `--cf-navbar-content-width` is now the width of the content without the space at its sides, and the content starts at the same edge as Container. Corrected: ChatThread follows its end only when the reader is there, and its live region skips closed menus. TableOfContents follows headings that change. A full-width SegmentedControl does not break words. Lightbox keeps the lines of a caption apart. MediaGrid draws no frame around a caption. The legal text of Footer starts at the edge on phones. A vertical Separator is in the middle of its row. The terms of DescriptionList follow the density.

  A `Kbd` in a Button is centered. A `LineChart` with `labelHidden` shows the position in the line of the legend. A printed `Log` shows all lines. A muted `Text` in a row header has the normal weight also inside another element.

  CheckboxGroup and DescriptionList have `minColumnWidth`, with the meaning that it has in Grid. In HTML, set `--cf-checkbox-group-min-column` or `--cf-description-list-min-column`. A Table row with `aria-current` has the look of a selected row.

- Add `ContextMenu`, `MenuBar`, submenus, and shortcuts:

  - `ContextMenu` opens a menu at the pointer after a right click, or at a position from code. It has the items of
    `DropdownMenu`.
  - `MenuBar` shows menus next to each other. While one is open, the arrow keys and the pointer open the others.
  - A menu item can have a `submenu`.
  - `IconButton` and `ToggleGroup` have the size `xs`. With `tooltip`, they show the name and the `shortcut` of each
    button.
  - Menu items, `Kbd`, and `CommandPalette` accept shortcuts such as `mod+d` and show Apple signs on Apple platforms.

- Add parts for messages:

  - `MessageQuote`, `Reactions`, `Poll`, `LinkPreview`, `AttachmentList`, `EmojiPicker`, and `VoiceRecorder` are new.
  - `ChatThread` shows a long conversation in parts (`onLoadOlder`, `onLoadNewer`), goes to the end (`onJumpToEnd`), opens at
    the first new message (`unreadFrom`), selects messages (`selected`), and moves the focus from message to message
    (`focusableMessages`). `authors` hides the names. A message can be `edited`, `read`, or have the variant `plain` or
    `event`. `showChatMessage` goes to a message.
  - `MessageComposer` has a `header`, takes pasted and dropped files (`onFiles`), and has shortcuts for Markdown marks
    (`formatting`).
  - `AudioPlayer` shows the `waveform` of a voice message.
  - `Listbox` items with `meta` have two lines, such as chats or mail.
  - `MediaGrid` has the variant `tiles`.
  - `Panel` has a second line (`description`) and content before the title (`leading`).
  - The avatar in `ChatThread` has the same letters and colors as `Avatar`.
  - `ActionBar` has no second frame in the footer of a `Panel`.
  - `Drawer` keeps free the space for the notch of a phone. `Popover` and `DropdownMenu` keep a space to the edge of the
    window.

- Add `Log`, `Calendar`, shortcuts for the page, and code from Shiki:

  - `Log` shows lines with a time and a level. It scrolls to new lines only if the reader is at the end.
  - `Calendar` shows one month with content for each day.
  - `useShortcuts` and `createShortcuts` run actions for keys such as `mod+s`, `?`, and `g l`. `Kbd` and menu items show
    the same text.
  - `Tabs` with the same `syncKey` have the same selection, also on the next page.
  - `CodeBlock` has a `title`.
  - `createShikiTransformer` gives code from Shiki the markup of `CodeBlock`.
  - `Markdown` reads the title and the marked lines of a code block, such as `title="theme.ts" {1,4-6}`.
