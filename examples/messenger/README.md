# messenger

A messenger with Vite and React: people, groups, and channels. The other people are simulated, and all data stays in the browser.

## Run

```sh
npm run dev        # http://localhost:5173
npm run build
npm run preview
```

## Files to read first

- `src/App.tsx`: the columns for each window size
- `src/store/store.ts`: the state, and how the browser keeps it
- `src/store/actions.ts`: all changes of chats and messages
- `src/store/simulation.ts`: the other people
- `src/store/files.ts`: photos, files, and voice messages in IndexedDB
- `src/conversation/Thread.tsx`: the part of a long conversation that is in the page
- `src/conversation/MessageBody.tsx`: the components for each type of content
- `src/data/seed.ts`: the first chats and messages
- `vite.config.ts`: the scripts that set the theme and the density before the first paint

## Decisions to keep

- The page contains only a part of a long conversation, at most `MAX` messages in `Thread.tsx`. `ChatThread` asks for more at both ends.
- The browser saves only the differences from the first data, not the 4000 messages of the long conversation.
- The chat and the message are in the address: `#chat/message`. The back button of the browser works.
- A message without a connection gets the status `failed` and a button to send it again.
- When storage is not available, everything works until the page closes. The settings show a message.
- A message body contains the components directly, without a `Stack`. `ChatThread` makes the spaces.
- The times of the first data depend on the first visit. All other data is fixed.
- On a phone, the conversation replaces the list, and the information is a `Drawer`. The page has only the height above the keyboard.

## Components

ActionBar, AnimatedSticker, AnimatedStickerToggle, AppShell, AttachmentList, AudioPlayer, Avatar, Badge, Button, ChatThread, Checkbox, Combobox, ContextMenu, DescriptionList, Dialog, Drawer, DropdownMenu, EmojiPicker, EmptyState, Fieldset, FormatBytes, Heading, Highlight, IconButton, Inline, Kbd, Lightbox, Link, LinkPreview, List, Listbox, Markdown, MediaGrid, MessageComposer, MessageQuote, Panel, Poll, Popover, Reactions, ResponsiveImage, SearchField, SegmentedControl, Splitter, Stack, Switch, Tabs, Text, TextField, ThemeProvider, ToastProvider, ToastViewport, VideoPlayer, VisuallyHidden, VoiceRecorder
