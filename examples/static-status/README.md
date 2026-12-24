# static-status

A status site in plain HTML with ES modules. It has no framework and no bundler. `build.mjs` turns JSON files into complete pages, and a script in the page keeps them current.

## Run

```sh
npm run build      # writes dist/
npm run preview    # http://127.0.0.1:4173
```

You must use a server, because browsers do not load ES modules from `file://`. Set `SITE_URL` for the addresses in the RSS feed.

## Files to read first

- `data/*.json`: services, incidents, and planned maintenance
- `site/js/render.js`: one function for each part of a page. The build and the browser use the same functions.
- `site/js/page.js`: controllers, polling, and the change of a part when the data changed
- `site/js/subscribe.js`: a dialog with a form, form errors, tabs, and a copy button
- `pages.mjs`: the complete HTML of each page
- `site/js/source.js`: loads the data and adds the incidents of the admin page from `localStorage`

## Decisions to keep

- `theme.js` is a normal script before the stylesheet. It blocks rendering, so the saved theme is set before the first paint. `build.mjs` writes it with `getThemeScript()`.
- The import map gives the browser the address of `@cofob/design-system-css`.
- All addresses are relative, so the site works in each folder.
- Without JavaScript, the pages show all data in UTC, and the history shows all incidents. With JavaScript, times are in the time zone of the visitor.
- `initDesignSystem()` runs one time, for the navigation. A part that is replaced has its own controllers. `page.js` destroys them before it writes new HTML.
- A part is written again only when its HTML changed. The focus, the value of a slider, and the open incidents stay.
- The browser draws the response times as a chart. Without JavaScript, the page shows a sparkline there.
- `html` in `site/js/html.js` escapes all values. Use it for all HTML from data.
- `build.mjs` moves the dates of the sample data, so the sample ends at the time of the build. Remove `moveDates` for real data.

To use no build step, load the files from a CDN and copy the output of `getThemeScript()` into the page:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@cofob2/design-system-css@0.6.0/dist/index.css" />
<script type="importmap">
  {
    "imports": {
      "@cofob2/design-system-css": "https://cdn.jsdelivr.net/npm/@cofob2/design-system-css@0.6.0/dist/index.js"
    }
  }
</script>
```

## Components

AppShell, SkipLink, Navbar, ThemeToggle, Container, Grid, Split, Breadcrumbs, Heading, Text, Link, Stack, Inline, Alert, Badge, StatusIndicator, UptimeBar, Sparkline, LineChart, RelativeTime, Timeline, Card, List, DescriptionList, Accordion, Pagination, SearchField, Highlight, EmptyState, Dialog, ConfirmDialog, Form, TextField, Textarea, Select, CheckboxGroup, SegmentedControl, Switch, Button, CodeBlock, Toast
