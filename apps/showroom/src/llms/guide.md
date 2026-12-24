## Rules

- Import `index.css` one time. No component adds CSS.
- Put the theme script in `<head>`. `ThemeProvider` alone starts too late, and the page flashes in the wrong theme. If you set `storageKey` or `defaultPreference`, give the script and the provider the same value.
- In HTML, call `initDesignSystem()` one time, in a module script. It connects the dialogs and the elements with `data-cf-*` attributes that are in the page at that moment. If you add elements later, call it with their new parent element. React and Svelte components do not need it.
- Use tokens for color and space, for example `var(--cf-color-text-muted)` and `var(--cf-space-4)`. A hex color does not change with the theme. Do not use `--cf-palette-*`.
- Build a page as `Container`, `Section`, `Stack`. The stylesheet removes the margins of headings, paragraphs, and lists, so `Stack` and `Inline` make the space. In an article, `Prose` makes it.
- Use one `h1`. The `level` of a `Heading` is its element. Without a `size` it also sets a very large text, so give a page title `size="2xl"` and a section title `size="lg"`.
- Use one primary button in each view. A `Button` without a `variant` is primary.
- A `Button` has `type="button"`. In a form, write `type="submit"`.
- Write a `Table` with `<thead>`, `<tbody>`, and `<th scope="col">`. It has no property for columns or data.
- Keep a `Dialog` or `Drawer` mounted and change `open`. One dialog is enough for all rows of a table.
- Show errors with `errors` of the `Form`. It puts each message at the field with that `name`. Fields from `/static` in React do not get them.
- Set the space above the target of a link with `--cf-scroll-offset` if the `Navbar` is sticky.
- Give each control a `label`, and each icon button a name. Do not use a placeholder as a label.
- `density` on a component, or `data-density` on any element, makes everything in it smaller: `compact` or `dense`. Use `dense` for editors, tables of data, and tools with many controls, and `comfortable` for a site.
- For a setting that changes while a person drags, use `onValueChange` to show the value and `onValueCommit` to save it.
- Do not show a state with color alone. Write the state as text in the `Badge`.
- Titles and labels are short and literal: "Settings", "Delete project". No slogans, and no small label above a title.
- Do not write your own button, input, dialog, menu, or toast. Look in the list below first.

## Names in HTML, React, and Svelte

- `Button` is `cf-button`, and its part is `cf-button__label`. Exceptions: `TextField` is `cf-input` in `cf-field`, `DropdownMenu` is `cf-menu`, and `ToastViewport` is `cf-toast-viewport`.
- A property for the look is a `data-*` attribute in HTML: `variant="secondary"` is `data-variant="secondary"`, and `fullWidth` is `data-full-width="true"`. Most default values need no attribute.
- Native attributes and events go to the native element: `disabled`, `href`, `aria-label`, `onClick` in React, `onclick` in Svelte.
- React takes elements: `footer={<Button>Save</Button>}`, `icon={Plus}`. Svelte takes snippets: `{#snippet footer()}`. An icon is a component from `lucide-react` or `@lucide/svelte`, and an inline SVG with the class `cf-icon` in HTML.
- The `trigger` of a `Dialog`, `Drawer`, `Popover`, or `DropdownMenu` is the text or the button in React. In Svelte it is a snippet that contains the whole button and gets `{ open, expanded, controls }`.
- React needs `ToastProvider` and `ToastViewport`, and `useToast()` gives `toast`. In Svelte, `ToastProvider` contains the viewport, and `toast` is an import, or `useToast()` for the nearest provider. In HTML, `getToastController()` of the result of `initDesignSystem()` has `toast`.

## Which component

- One of several options: `SegmentedControl` for two to five short ones, `RadioGroup` for options with a description, `Select` for more, `Combobox` for a list to search, also with `multiple` or with results from a server. `TagsInput` for free text values. `Listbox` for a list that is always visible.
- Yes or no: `Switch` for a setting, `Checkbox` for consent or a selection. Several options: `CheckboxGroup`, or `ToggleGroup` in a toolbar.
- A number: `NumberField` if it is exact, `Slider` if it is approximate. `ColorField` for a color. A date or a time: `DateField`, `TimeField`, or `Calendar` for a month that is always visible or has content in its days.
- Fields: `FieldLayout` puts the labels at the start, `FieldRow` puts several controls after one label, and `FieldList` has rows that a person adds and removes. `ActionBar` keeps the buttons of a long form on the screen.
- A message: `Alert` stays on the page, a toast shows a short result, `toast.promise` follows a request, `error` belongs to one field, and `EmptyState` replaces an empty list.
- On top of the page: `Dialog` for a short form, `ConfirmDialog` or `useConfirm()` for a question, `Drawer` for more content, `Popover` for details, `DropdownMenu` for actions, `ContextMenu` for a right click, `Tooltip` for one description. An `IconButton` with `tooltip` needs no `Tooltip`. `useShortcuts` (`createShortcuts` in HTML) runs actions by keys, and `Kbd shortcut` shows them.
- Navigation: `Navbar` for a site, `Sidebar` for an app, `TabNav` for the pages of one object, `Split` for a column next to the content, `PageLinks` for the next and the previous page.
- An application that fills the window: `AppShell` with `fullHeight`, `MenuBar`, `Splitter` for areas that a person resizes, `Panel` for an area with a bar that scrolls inside, `Tabs` with `fullHeight` for several panels in one place, `Tree` for nested items, and `StatusBar`.
- Parts of a page: `Tabs` for one at a time, `Accordion` for optional details, `Disclosure` for one of them, `SegmentedControl` for another view of the same data. `Tabs` with the same `syncKey` change together and keep the choice, for example the operating system.
- Loading: `Spinner` for a short wait, `Skeleton` for content with a known layout, `Progress` for a known length, `loading` on a `Button` after a click.
- Data: `Table` to compare objects, with `TableSortHeader`, `TableSelection`, `TableSkeleton`, and `TableEmpty`, `List` for rows with actions, `Board` for cards in columns, `DescriptionList` for one object, `Stat` for one number, `Timeline` for a history, `UptimeBar` for the status of each day, `Meter` for a value in a range, `Sparkline` for a trend, `LineChart` for lines with axes and values, `Log` for lines of output that arrive.
- Numbers and dates: `FormatNumber`, `FormatBytes`, `RelativeTime`, or the functions `formatNumber`, `formatDate`, and others from the CSS package.
- A chat: `ChatThread` with `MessageComposer`. Parts of a message are `MessageQuote`, `MediaGrid`, `AttachmentList`, `LinkPreview`, `Poll`, `AudioPlayer`, and `Reactions`. `EmojiPicker` and `VoiceRecorder` go with the composer.
- A short label: `Badge` or `StatusIndicator` for a status, `Tag` for a topic.
- Text from an author: `Markdown` renders it, and `RichTextEditor` edits it. Code in a sentence is `Code`, and more lines are a `CodeBlock`.
