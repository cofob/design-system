# workspace

An application for a team of six that builds a weather station: chat, notes, files, and tasks. A message can become a
task or a note, and notes, tasks, and files have links in messages. There is no server. All data is in `localStorage`.

## Run

```sh
npm run dev
npm run build    # writes build/
npm run preview
```

## Files to read first

- `src/lib/store.svelte.ts`: all data and the methods that change it
- `src/lib/simulation.svelte.ts`: the part that a server replaces. It confirms messages, and colleagues answer.
- `src/routes/+layout.svelte`: navbar, sidebar, and search
- `src/routes/chat/[channel]/+page.svelte` and `src/lib/components/MessageBody.svelte`: the conversation
- `src/lib/screen.ts` and `src/lib/components/MasterDetail.svelte`: layout from a phone to an ultrawide screen
- `src/lib/components/TaskBoard.svelte`: tasks in a `Board`
- `src/app.css`: only the parts that the design system does not have

## Decisions to keep

- `ssr` is off, because the data is only in the browser. Each route is still an HTML file, so direct links work on a
  static server. The open note, task, file, or message is in the query of the address.
- The hook in `src/hooks.server.ts` writes the theme script into `<head>`. `ThemeScript` cannot do it without `ssr`.
- `#note/parts` in Markdown is a link to a note. The editor removes links with unknown protocols, so the address
  starts with `#`. See `src/lib/references.ts`.
- The window does not scroll. `AppShell fullHeight` has a `Splitter`, and each pane scrolls.
- From 100rem, the details of a task or a file are a `Panel` next to the list. On narrower screens they are a
  `Drawer`. A phone shows the list of notes or one note.
- Files over 400 kB stay only in the memory of the page, because `localStorage` has space for about 5 MB.
- To see failed messages and uploads, select "No connection" in the menu of the user.

The stickers are from [PhilippSilverFoxPack](https://t.me/addstickers/PhSilver) and belong to their authors. They load
from `sticks.cfb.wtf`. The files in `static/` were made for this example.

## Components

Alert, AppShell, AsciinemaPlayer, AudioPlayer, Avatar, Badge, Board, Button, ChatThread, Checkbox, CodeBlock,
Combobox, CommandPalette, ConfirmDialog, Container, DateField, DescriptionList, Dialog, Drawer, DropdownMenu,
EmptyState, Figure, FileUpload, FormatBytes, Grid, Heading, Highlight, IconButton, Inline, InlineEmoji, Kbd,
Lightbox, Link, List, Markdown, MessageComposer, Navbar, Panel, Popover, Progress, RelativeTime, RichTextEditor,
SearchField, Section, SegmentedControl, Select, Sidebar, SkipLink, Split, Splitter, Stack, StatusIndicator, Stepper,
stickers, TableOfContents, Tag, TagsInput, Text, Textarea, TextField, ThemeToggle, Toast, ToggleGroup, VideoPlayer
