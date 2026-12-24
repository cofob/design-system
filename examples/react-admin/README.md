# react-admin

Admin application for a small hosting platform: 48 services with deployments, logs, variables, backups, members, and an account page.

## Run

```sh
npm run dev
npm run build    # writes dist/
npm run preview
```

## Files to read first

- `src/App.tsx`: pages by address
- `src/router.ts`: router on the hash, filters in the address, and the question before unsaved changes are lost
- `src/store/store.ts`: one typed store, optimistic changes with rollback, and undo
- `src/api.ts`: requests to a server that the browser simulates
- `src/pages/service/`: deployment with live steps, log, variables, and settings
- `vite.config.ts`: theme script

## Decisions to keep

- `src/main.tsx` imports `@cofob/design-system-css/index.css` one time. `src/styles.css` has only the parts that the design system does not have: the widths of the columns and the width of a sparkline in a table.
- A small Vite plugin writes `getThemeScript()` into `<head>`. Without it, the page flashes in the wrong theme before React starts.
- `change()` puts back only the items that it changed, so a failure does not remove other changes.
- A reload that started before a local change has old data. `load()` then asks again.
- The address holds the page, the filters, and the open dialog, so a link shows the same view.
- `useFormat()`, `Num`, `Bytes`, and `Ago` use the language and the time zone from the account page. Do not format numbers or dates in another way.
- The application uses the complete width. `Columns` puts panels beside the content from 108rem, and in more columns from 160rem. There, a click on a service shows it beside the table; on smaller screens, it opens its page.
- `DataTable` is the only place that sets the density. To add a density, change `densities` in `src/store/settings.ts`.
- The two traffic charts have one cursor, in `src/components/TrafficPlot.tsx`.
- `src/shell/shortcuts.ts` has all shortcuts. The page and the dialog with the list use the same names, such as `g o`.
- Printed pages have no controls. `cf-screen-only` hides the filters and the actions.
- The browser continues to follow a deployment after a failed request, because the deployment runs on the server.

Changes stay in memory, and the settings stay in `localStorage`. To see the loading and error states, open Account and change the simulated network. To use your API, replace `api` and `uploadBackup` in `src/api.ts`.

A service needs the variable `DATABASE_URL`. `exports` and `ocr-worker` do not have it, so their deployments fail until you add it.

## Components

AppShell, SkipLink, Navbar, Sidebar, ThemeToggle, CommandPalette, Popover, DropdownMenu, Avatar, IconButton, Button, Kbd, Container, Section, Stack, Inline, Grid, Split, Card, Heading, Text, Link, Breadcrumbs, TabNav, Stat, Sparkline, LineChart, Meter, UptimeBar, Progress, Timeline, Stepper, StatusIndicator, Badge, DescriptionList, List, Disclosure, Code, TerminalCodeBlock, Log, Highlight, Table, TableSortHeader, TableSelection, TableCheckbox, TableSkeleton, TableEmpty, Pagination, Form, FieldList, ActionBar, Fieldset, TextField, PasswordInput, SearchField, Textarea, NumberField, Select, Combobox, TagsInput, RadioGroup, CheckboxGroup, Checkbox, Switch, Slider, SegmentedControl, ToggleGroup, FileUpload, Dialog, ConfirmDialog, Drawer, Tooltip, Alert, EmptyState, Skeleton, VisuallyHidden, FormatNumber, FormatBytes, RelativeTime, ThemeProvider, ToastProvider, ToastViewport, and the hooks `useTheme`, `useToast`, `useConfirm`, `usePolling`, `useMediaQuery`, `useShortcuts`
