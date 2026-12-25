# @cofob/design-system-markdown

## 0.6.1

### Patch Changes

- 789ea1f: Keep the colors of buttons and other components if the Markdown or editor styles load before `index.css`.

## 0.6.0

### Minor Changes

- The Svelte component needs Svelte 5.20 or newer.
- Add the density steps `compact` and `dense`. Set `data-density` on `<html>` or any element, or `density` on a React or Svelte component. The default design does not change. `Density` is the exported type.

  `Table` uses the same steps. Its `data-density` is now on the container, and the controls in a compact table are compact too. Without `density`, a table follows the density around it.

- Add the `Markdown` component for HTML, React, and Svelte. It renders CommonMark and the GitHub extensions with the
  components of the design system, does not pass HTML through, and allows only safe URL protocols.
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
