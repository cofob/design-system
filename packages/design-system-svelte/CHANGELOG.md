# @cofob/design-system-svelte

## 0.6.1

### Patch Changes

- @cofob/design-system-css@0.6.1

## 0.6.0

### Minor Changes

- React `Checkbox`, `Switch`, and `Radio` accept their label as children; before, children crashed the render. React also has `Button` `fullWidth`, `Checkbox` `indeterminate`, `Switch` and `Radio` `onCheckedChange`, `Select` `options` and `placeholder`, and `TextField` `leading` and `trailing`. React `Footer` renders its children, and the types of React `Tabs` and `Accordion` no longer accept children, which had no effect. Svelte `Section` has `spacing` and `surface`.

  React `Badge` has `variant`, React `Tag` has `size`, and Svelte `Card` has `as`. React `EmptyState` renders its children. `CodeBlock` and `TerminalCodeBlock` use a custom copy label in the accessible name of the button.

  Svelte `DropdownMenu` has `size`, React `Container` accepts the size names of Svelte, and React `triggerLabel` also names text and element triggers.

  Svelte `TextField`, `Textarea`, and `Select` apply `defaultValue`, and Svelte `Checkbox`, `Switch`, and `Radio` apply `defaultChecked`; before, the control stayed empty. React `Section` has the same default spacing as Svelte and HTML; use `spacing="lg"` for the previous space.

- Add `Split`, a side column next to the content. Add `sticky` to `Navbar`, and `lines` to `Text` and `Heading`. Anchors stop below a sticky `Navbar`: the new `--cf-scroll-offset` token holds the space, and `TableOfContents` follows it.

  `Container` with the wide size is 80rem wide, from the new `--cf-content-wide` token; before, it had the default width. React `Stack` and `Inline` accept all values of `gap` and `align` that the CSS has. In HTML, a nested `cf-stack` or `cf-inline` without `data-gap` has its default gap; before, it took the gap of the outer one.

  The base styles balance the lines of headings, limit `iframe` to its container, and set the text size on phones, the tab width, the line of `hr`, and the accent color of native controls. Cards, the Captcha, and the play button of `VideoPlayer` lift only under a mouse, so the effect does not stay after a tap.

- Add LineChart and Swatch. Items of DescriptionList get `detail` and `total`.
- Add MessageComposer. ChatThread shows date separators, people who type, and the send status of each message with a retry action. A scrollable thread stays at the end, counts new messages, and keeps its position when older messages load. The space below its last message is the same in all browsers.
- Add `List`, `Disclosure`, and `Lightbox`, with a lightbox controller. `Disclosure` animates its height in all browsers, and `animate` turns the animation off. `Accordion` also animates in Firefox and Safari now. Safari animates only the opening. `Avatar` and `IconButton` accept `badge` for a count or a dot and `badgeLabel` for its hidden text.
- Add the density steps `compact` and `dense`. Set `data-density` on `<html>` or any element, or `density` on a React or Svelte component. The default design does not change. `Density` is the exported type.

  `Table` uses the same steps. Its `data-density` is now on the container, and the controls in a compact table are compact too. Without `density`, a table follows the density around it.

- Button and IconButton can be links with `href`. Checkbox and Switch show an `error`. Table has `verticalAlign`, Meter has `showThresholds`, Slider has `layout="inline"`, Tabs has `scrollable`, and Stack and Inline have `as`. MessageComposer sends a message without text with `allowEmpty` and gives its textarea (`inputRef` in React, `input` in Svelte). Each message of ChatThread has `data-message-id`, and a Svelte `body` snippet gets the message. RichTextEditor has `linkProtocols`. React Section, Heading, Stack, and Inline take a `ref`, and `/static` also exports CodeBlock and TerminalCodeBlock. New custom properties: `--cf-chat-max-width`, `--cf-chat-max-height`, `--cf-slider-label-width`, and `--cf-scrollbar-gutter`.

  The `label` of Table names the table. Its scroll container is a group and not a region. In HTML, set `role="group"` on the container and `aria-label` on both. `className` and `class` of Select go to the control around the select element.

  `--cf-navbar-content-width` is now the width of the content without the space at its sides, and the content starts at the same edge as Container. Corrected: ChatThread follows its end only when the reader is there, and its live region skips closed menus. TableOfContents follows headings that change. A full-width SegmentedControl does not break words. Lightbox keeps the lines of a caption apart. MediaGrid draws no frame around a caption. The legal text of Footer starts at the edge on phones. A vertical Separator is in the middle of its row. The terms of DescriptionList follow the density.

  A `Kbd` in a Button is centered. A `LineChart` with `labelHidden` shows the position in the line of the legend. A printed `Log` shows all lines. A muted `Text` in a row header has the normal weight also inside another element.

  CheckboxGroup and DescriptionList have `minColumnWidth`, with the meaning that it has in Grid. In HTML, set `--cf-checkbox-group-min-column` or `--cf-description-list-min-column`. A Table row with `aria-current` has the look of a selected row.

- Extend toasts and alerts, and add polling:

  - `toast.promise()` shows one toast from the start of a task to its result, and `toast.update()` changes a toast
    by its ID. `pending` shows a spinner and stops the timer.
  - Toasts are in the top layer. They stay visible and operable while a modal dialog is open.
  - Svelte has `useToast()`, which shows toasts in the nearest `ToastProvider`. All viewports of a provider show
    its toasts. `ToastViewport` accepts `closeLabel` in Svelte and `data-close-label` in HTML.
  - `Alert` accepts `variant="banner"` for a message at the top of a page.
  - `usePolling()` for React and Svelte and `createPolling()` for HTML call an async function at an interval.

- Add DateField, TimeField, PasswordInput, and SearchField. `TextField` and `Textarea` have a character counter (`showCount`, `countLabel`), and `Textarea` can grow with its text (`autosize`, `maxRows`). In HTML, the counter, the password button, and the clear button use new controllers that `initDesignSystem()` starts.

  Fields that fail native validation (`:user-invalid`) have the error border. Native date and time inputs have the icons of the system. On touch screens, the text of all inputs is at least `1rem`, so iOS does not zoom in on focus.

- Add Form, Fieldset, and ToggleGroup, with matching controllers. Form shows errors by field name at every field. FileUpload shows upload progress and errors, image thumbnails, and an `error`, accepts pasted files, and has a controller for HTML. `FileUpload` shows sizes with decimal units, for example 1.5 MB for 1,500,000 bytes, like `FormatBytes`.
- Fix form, media, code, and pagination behavior, and align it across adapters. Form resets, Combobox text, and FileUpload submissions now match what the controls show. A form reset reports the initial value of a changed RadioGroup, Slider, Combobox, or FileUpload through its change callback, also when a React parent controls the value. React `RadioGroup` is now a client component and accepts a ref. Nested `initDesignSystem()` or copy controller roots copy once per click. Unlabelled code blocks are no longer region landmarks. Add `completeLabel` to Stepper, `tone` to the React IconButton, `underline` to the React Link, and `quiet` to the Svelte Link. IconButton `variant` and `tone` and the Link emphasis props now change the rendering.
- Add `ActionBar`, buttons that stay at the bottom of the window while the page scrolls, and `PageLinks`, links to the previous and the next page.

  - `AppShell` has `width` for wide and full-width pages, and `fullHeight` for an app that fills the window.
  - `Section` has `layout="side-by-side"` and `titleSize`. React `Section` has `eyebrow`, `title`, and `description`, as Svelte has. The `title` of React `Section` is now a heading, not the native tooltip.
  - `Section` with a `title` takes its accessible name from it. The lines of `description` have about 75 characters.
  - `Split` has `narrowSide="hidden"`, which removes the side column in a narrow container.
  - `Prose` has `readableText`, which limits the lines of text and keeps the complete width for code, tables, and figures.
  - In a table, a muted `Text` in a row header has the normal weight, and `data-controls` keeps the height of rows with small buttons.
  - In `Prose`, alerts, tabs, timelines, figures, and players have the space of code blocks. The first and the last element of an alert, a tab panel, and a timeline body have no outer space.
  - A `Select` in the actions of `Navbar` is as wide as its text, and a brand on a phone breaks only between words.
  - A sticky `Navbar` scrolls with the page in a window lower than 24rem. Next to the sidebar button, its parts are closer together on phones.
  - `Footer` with `brand={null}` has no brand.
  - Printed pages have no skip link, sidebar, tab navigation, breadcrumbs, table of contents, pagination, or players. The class `cf-screen-only` hides other elements on paper.

  `StatusBar` items that have no space cannot have the focus. In HTML, add `data-cf-status-bar`. `Tabs` are not wider than their container in a grid or a flex row.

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

- Add Sidebar, TabNav, `useMediaQuery`, and the `VIEWPORT_QUERIES` constants. CommandPalette loads results while the user types (`search`) and supports nested pages (`groups` on a command). A held Enter key no longer runs a command.
- Add SegmentedControl, CheckboxGroup, NumberField, CopyButton, TableOfContents, and CommandPalette, with matching controllers. Copy buttons accept `data-copy-value`, and overlapping or destroyed copies no longer change the button state late.
- Add the static `Grid`, `ButtonGroup`, `Kbd`, `DescriptionList`, `Stat`, `Timeline`, `VisuallyHidden`, and `Figure` components, and the `getKeyboardLabel` helper.
- Add ColorField. NumberField gets `scrub`, `calculate`, `unit`, `leading`, `mixed`, `showStepButtons`, and `maximumFractionDigits`. NumberField, Slider, and ColorField report the end of a change with `onValueCommit`.
- Add confirmations, dialog sizes, and menu groups:

  - `ConfirmDialog` asks a question with a confirm and a cancel button. It shows a pending state while the promise of
    `onConfirm` runs, and an error if it is rejected.
  - `useConfirm()` in React and Svelte and `createConfirm()` in the CSS package ask from code:
    `const ok = await confirm({ title })`.
  - `Dialog` has `size` and `fullScreenOnMobile`. Long content scrolls between the header and the footer.
  - The page behind an open Dialog, Drawer, or CommandPalette does not scroll.
  - `DropdownMenu` has groups, separators, icons, shortcut hints, and checkbox and radio items. Destructive items are
    red.
  - React `Dialog`, `Drawer`, `Popover`, `DropdownMenu`, and `Tabs` forward refs.
  - A press outside a menu or popover without focus inside no longer moves focus to its trigger.

- Add components for app windows:

  - `Splitter` puts areas next to each other or below each other. A person changes the sizes with the pointer or the keyboard. `onValueCommit` reports a finished change. The controller is `createSplitterController`.
  - `Panel` fills an area. The bar and the footer stay visible while the content scrolls.
  - `StatusBar` shows short facts in one line. The last items disappear if there is no space.
  - `FieldLayout` puts the labels of its fields at the start of the line, and above the controls if it is narrow.
  - `FieldRow` puts several controls in one line with one label and an optional button.

  `Tabs` has `fullHeight`: the tabs fill the height of the parent. `DescriptionList` has `align="end"` for numbers at the end of the line.

- Add the `Code` and `Highlight` components. `Code` can copy its text: `copyable` accepts `"click"`, `"button"`, and `"hover"`. `CodeBlock` gets `lineNumbers`, `highlightLines`, and `files`. `Prose` styles tables, media, figures, task lists, definition lists, and all heading levels, and `data-not-prose` turns its styles off for a part of the content. Add the `--cf-syntax-*` tokens, `shiki.css`, and print styles.
- Add FieldList and Board. FieldList shows rows of fields that a person adds and removes. Board shows columns with cards that a person moves by dragging, with the keyboard, or with a menu. MessageComposer has `suggestions` for words that start with a sign, such as @. `insertText` writes at the cursor of a field. `findTreeMove` finds the move for a button or menu next to a Tree.
- Add TagsInput. Combobox gets `multiple`, `loadOptions`, `clearable`, `labels`, and option groups, and announces the number of results. The HTML Combobox now sees changed options and shows a text when no option matches.
- Add `StatusIndicator`, `UptimeBar`, `Meter`, `Sparkline`, `RelativeTime`, `FormatNumber`, and `FormatBytes`. The CSS package has the formatters `formatNumber`, `formatBytes`, `formatDuration`, `formatRelativeTime`, `formatDate`, and `formatDateTime`.
- Add table sorting (`TableSortHeader` and the `sort` parameters of `Table`), row selection (`TableSelection` and `TableCheckbox`), `TableSkeleton`, and `TableEmpty`. `Table` has `maxHeight` with a sticky header, and `data-numeric` aligns number cells. `Pagination` has the same parameters in React and Svelte: React accepts `page`, `totalPages`, `getHref`, and `siblingCount`, and both accept `previousLabel`, `nextLabel`, and `pageLabel`. In React, `currentPage`, `previousHref`, and `nextHref` are deprecated.
- Add `AnimatedEmoji`, an animated emoji with the size of the text. `InlineEmoji` and `AnimatedEmoji` accept `repaint`, which gives a single-color emoji the color of the text.
- Add `Log`, `Calendar`, shortcuts for the page, and code from Shiki:

  - `Log` shows lines with a time and a level. It scrolls to new lines only if the reader is at the end.
  - `Calendar` shows one month with content for each day.
  - `useShortcuts` and `createShortcuts` run actions for keys such as `mod+s`, `?`, and `g l`. `Kbd` and menu items show
    the same text.
  - `Tabs` with the same `syncKey` have the same selection, also on the next page.
  - `CodeBlock` has a `title`.
  - `createShikiTransformer` gives code from Shiki the markup of `CodeBlock`.
  - `Markdown` reads the title and the marked lines of a code block, such as `title="theme.ts" {1,4-6}`.

- Add Tree and Listbox. Tree shows nested items with selection, links, buttons in rows, new names in place, and moving by dragging or with the keyboard. Listbox is a visible list of options. Both follow the ARIA keyboard patterns. `moveTreeItems` changes nested items after a move.
- `ChatThread` has `actions` for content next to each message and `fullHeight` to fill a `Panel`. A `MessageComposer` in the footer of a `Panel` has its full width. `href` on an item of `Board` makes the card a link. A short `trailing` value of `List` stays next to the title in a narrow list. A text field in an `Inline` with `wrap={false}` takes the free space.

### Patch Changes

- `RadioGroup` reports a change of a `Radio` child, and has `aria-invalid` with an error. `Select` returns to its initial value in a form reset. `Select` and `NumberField` keep what a person did before the hydration. `Navbar` and `Footer` accept links with the same `href`. The package needs Svelte 5.20 or newer.
- Use the dark shadows when the system theme is dark and JavaScript does not run. Stop ThemeToggle from cutting off the bottom of its label.
- Correct defects.

  - React fields without a `label` show `hint` and `error`.
  - The toast list in React and Svelte is a `div` with the role `region`, as in HTML. Toasts do not cover the footer of an open Drawer.
  - A field in a Grid keeps its height beside a field with a message. A Heading in Stack, Inline, and Grid has no margin of its own.
  - The triggers of Popover and DropdownMenu align with other buttons.
  - A Navbar in an AppShell with a Sidebar starts at the edge. On phones, both are one bar.
  - Stepper has the state `error` and the parameter `errorLabel`.
  - SkipLink moves the focus and does not change the URL.
  - An SVG icon in an HTML Button has a size. The fullscreen icon of VideoPlayer has open corners. The time in AudioPlayer and VideoPlayer is centered.
  - Sidebar keeps the focus when its drawer closes on a wide screen.
  - `initDesignSystem()` can run again on the same elements. It has the options `theme` and `copyResetAfter`.
  - `onPreferenceChange` of ThemeProvider does not run for the stored theme at the start.
  - Kbd is 11px or larger.
  - Accordion, Disclosure, and dialog backdrops do not fade with reduced motion.
  - `createPolling` has `enabled` and `setEnabled()`.
  - A Button or IconButton with `loading` keeps the focus. It has `aria-disabled` and not `disabled`.

- Dialog and Drawer do not cause an error in Firefox if they are removed while they close.
- 494b1c5: Also publish packages to npm under the `@cofob2` scope.
- Fix overlay, navigation, toast, and theme behaviour in all adapters:

  - Escape closes only the topmost surface, so a menu, popover, or tooltip inside a dialog no longer closes the
    dialog, and a nested React dialog no longer closes its parent.
  - Dialogs return focus to their last opener, also when a menu item opened them. They ignore drags that end on
    the backdrop and cancelled file pickers, and they start at an `autofocus` field (`data-cf-autofocus` in React).
  - Menus cycle typeahead matches, close on Tab, and no longer block browser shortcuts in Svelte.
  - Tooltips can be hovered. Hovered or focused toasts do not expire.
  - Tab lists stay reachable when the active tab is disabled or missing, and arrow keys follow RTL.
  - Themes synchronize between browser tabs, and `ThemeScript` accepts `defaultPreference`.
  - `destroy()` restores ARIA attributes, and `initDesignSystem()` exposes `getToastController()`.
  - A dialog that opens again right after it closes stays open. Its late close event no longer moves focus.

- A `Section` without `spacing` has no space of its own in a `Stack` or `Grid`, because the gap makes the space.
- The navigation of the React Navbar has the name "Main navigation", as in Svelte, so it differs from a Sidebar. A Navbar without links renders no empty list. Prose in Svelte is an `article`, as in React. A Navbar above a Sidebar uses the full width. PostCard titles look the same in HTML, React, and Svelte. StatusIndicator does not break words in a narrow table column. SearchField keeps its width when the clear button appears.
- Fix shared styles. Selected states stay visible in forced colors, and selection controls, tooltips, drawers, and code
  render correctly in right-to-left pages. Indeterminate progress has a visible indicator, long content wraps inside its
  component, focus outlines are no longer clipped, and small close and remove buttons meet the 24px target size.

  Vertical `Tabs` show the tabs in a column next to the panel. Before, `orientation` changed only the arrow keys.

  `Card` has a style for `outlined`, solid `Badge` uses its tone, and `Alert` has styles for `neutral` and `accent`. Radio, checkbox, and segmented groups no longer keep the 2px margin of `fieldset`, and full-width `SegmentedControl` options have equal widths.

  `size` changes `TextField`, `Textarea`, `Select`, `Checkbox`, `Switch`, `Radio`, `DropdownMenu`, and `AnimatedStickerToggle`; before, it had no effect. Images with `width` and `height` attributes keep their aspect ratio when they shrink.

  `ChatThread` keeps line breaks only in the message text (`cf-chat__text`), so indented HTML no longer shows blank lines. In HTML, add this class to text that contains line breaks.

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies [494b1c5]
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @cofob/design-system-css@0.6.0

## 0.5.0

### Minor Changes

- 9de57cd: Render ANSI colors, text styles, and safe OSC 8 hyperlinks in terminal output across native, React, and Svelte presentations.
- 3da25bd: Add radio groups, breadcrumbs, configurable linear and circular progress indicators, spinners, pulsing skeletons, separators, comboboxes, drawers, file uploads, sliders, steppers, and themed audio and video players across the CSS, React, and Svelte packages.

### Patch Changes

- Updated dependencies [9de57cd]
- Updated dependencies [3da25bd]
  - @cofob/design-system-css@0.5.0

## 0.4.1

### Patch Changes

- Updated dependencies [75df12b]
  - @cofob/design-system-css@0.4.1

## 0.4.0

### Minor Changes

- fa162ed: Persist the global animated-sticker preference across page reloads. Support optimized WebP first frames for video-based stickers while retaining trusted inline SVG first frames for vector TGS animations.

### Patch Changes

- ed47d11: Keep `ResponsiveImage` visible in dark themes when no `darkImage` artwork is provided, and visually group
  consecutive `ChatThread` messages from the same sender while preserving per-message timestamps and accessible
  sender context. Make the entire `LatestPostCard` an accessible link and remove borders from avatar surfaces.
  Make `PostCard` and `SearchResultCard` single accessible links so their complete surfaces navigate to the post.
  Keep `Footer` content inset from viewport edges on narrow screens.
  Add explicit narrow, default, and full width choices to `Prose` for responsive article layouts.
  Reduce large `Section` spacing at tablet widths so collapsed navigation stays close to page content.
- Updated dependencies [fa162ed]
- Updated dependencies [ed47d11]
  - @cofob/design-system-css@0.4.0

## 0.3.0

### Minor Changes

- 9440e47: Pause animated sticker video playback while the sticker is outside the viewport and resume it when the sticker becomes visible again. Remove the inline first-frame skeleton from the DOM after playback starts, restoring it for fallback states and controller cleanup. Add a global `data-cf-animated-stickers` flag, imperative helpers, and Native/React/Svelte `AnimatedStickerToggle` components that unload every WebM while leaving static SVG/WebP stickers available.

### Patch Changes

- Updated dependencies [9440e47]
  - @cofob/design-system-css@0.3.0

## 0.2.0

### Minor Changes

- 7b0356c: Add the cross-adapter AnimatedSticker component with an inline first-frame SVG fallback, reduced-motion handling, lazy WebM loading, a static first-frame mode, and native controller support. Introduce the independently versioned sticker asset package with optimized media, sharded catalogs, and generated React/Svelte components.

### Patch Changes

- Updated dependencies [7b0356c]
  - @cofob/design-system-css@0.2.0

## 0.1.1

### Patch Changes

- d0ac55e: Add the application shell, avatar, inline emoji, and media grid contracts required by cofob.dev; render published and updated post dates and highlighted search tags; and preserve linked chat messages consistently across HTML, React, and Svelte.
- Updated dependencies [d0ac55e]
  - @cofob/design-system-css@0.1.1
