# scene-editor

A 3D scene editor with Vite and React. It shows the `dense` density: many panels and controls in one window. The 3D view is a small WebGL2 renderer without other packages.

## Run

```sh
npm run dev        # http://localhost:5173
npm run build
npm run preview
```

## Files to read first

- `src/commands.ts`: all commands. The menu bar, context menu, toolbar, command palette, shortcuts, and console use this list
- `src/store/store.ts`: the state and the undo history
- `src/store/density.ts`: the density of the complete page
- `src/store/layout.ts`: the panels for each window size
- `src/Dock.tsx`: the panels in `Splitter` and `Tabs`
- `src/parts/ValueField.tsx`: a `NumberField` for a number of the scene, with calculation, dragging, and one history step for each change
- `src/viewport/`: renderer, camera, selection, and handles
- `vite.config.ts`: the scripts that set the theme and the density before the first paint

## Decisions to keep

- `data-density` is on `<html>`. The components and the parts of this project use the same tokens, so one attribute changes all sizes.
- A command is defined one time. Add a function to `commands.ts`, not to a button.
- A scene is not changed in place. Each step in the history keeps the scene before it. Changes of one drag are one step: a field changes the scene in `onValueChange` and ends the step in `onValueCommit`.
- The view draws only after a change, not in a loop.
- Each function that uses dragging also has a way with the keyboard: arrow keys in the view, `Alt` and arrow keys in the tree, arrow keys on dividers and keys.
- On a phone, the panels are tabs below the view, and the command palette replaces the menu bar.
- Without WebGL2, the page shows a message in the view, and the panels still work.

## Components

Alert, AppShell, Badge, Button, ButtonGroup, Checkbox, CodeBlock, ColorField, CommandPalette, ContextMenu, DescriptionList, Dialog, Disclosure, DropdownMenu, EmptyState, FieldLayout, FieldRow, FileUpload, FormatBytes, IconButton, Kbd, List, Listbox, Log, MenuBar, Meter, NumberField, Panel, Popover, SearchField, SegmentedControl, Select, Separator, SkipLink, Slider, Splitter, Stack, StatusBar, StatusIndicator, Switch, Table, TableCheckbox, TableEmpty, TableSelection, TableSortHeader, Tabs, Text, TextField, ThemeProvider, ThemeToggle, ToastProvider, ToastViewport, ToggleGroup, Tree, VisuallyHidden
