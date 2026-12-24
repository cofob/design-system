# sveltekit-settings

The account area of a map service: profile, security, notifications, API keys, billing, and data export. All pages work without JavaScript.

## Run

```sh
npm run dev
npm run build
ORIGIN=http://localhost:3000 npm start
```

adapter-node needs `ORIGIN`. Without it, SvelteKit rejects forms with status 403. The current password of the sample account is on the security page.

## Files to read first

- `src/lib/server/account.ts`: the account of one session, its storage, and the `save` function that all actions use
- `src/lib/server/profile.ts`: validation of one form. Each subject has its own module.
- `src/routes/profile/+page.server.ts` and `+page.svelte`: one page from the load function to the form
- `src/lib/forms.svelte.ts`: what JavaScript adds to a form
- `src/lib/components/Page.svelte`: the title and the breadcrumbs of all pages
- `src/lib/components/LinksFields.svelte`: a list of fields that also works without JavaScript

## Decisions to keep

- Every change is a form action. After a successful action, the server saves a message and redirects. The next page shows the message as an Alert without JavaScript and as a toast with JavaScript.
- An action that shows a secret one time (an API key, recovery codes) does not redirect, because the server cannot show the secret again.
- The server validates. It returns the rejected values and one message for each field. `novalidate` turns off the browser messages, so the user sees all errors at the same time.
- Combobox and TagsInput need JavaScript. The server renders a Select and a TextField, and the page replaces them after it starts. `src/lib/enhanced.svelte.ts` holds this state.
- `src/lib/pricing.ts` has no server code. The plan page uses it for the preview, and the action uses it for the invoice.
- `src/lib/qr.ts` creates the QR code, so the two-factor secret does not go to another service.
- Each group of fields is a side-by-side Section. A Grid with columns of at least 34rem shows the groups next to each other on a wide screen.
- FieldList shows one empty row without JavaScript. The server ignores empty rows, so an emptied row also removes a link.

The storage is one JSON file for each session in `DATA_DIR` (`.data` if it is not set). Replace the two file functions in `src/lib/server/account.ts` with a database.

## Components

Alert, AppShell, Avatar, Badge, Breadcrumbs, Button, Card, Checkbox, CheckboxGroup, Code, CodeBlock, Combobox, Container, DateField, DescriptionList, Disclosure, EmptyState, FieldList, FileUpload, Form, Grid, Heading, Inline, Link, List, Meter, Navbar, NumberField, Pagination, PasswordInput, Progress, RadioGroup, RelativeTime, Section, SegmentedControl, Select, SkipLink, Split, Stack, StatusIndicator, Stepper, Switch, Table, TabNav, TagsInput, Text, Textarea, TextField, ThemeProvider, ThemeScript, ThemeToggle, TimeField, toast, ToastProvider, useConfirm, usePolling, VisuallyHidden
