# keyboard

The page of a split mechanical keyboard. The keyboard is a 3D picture that the page draws with its own WebGL code. You can turn it, press its keys with your keyboard, configure it, and order it.

## Run

```sh
npm run dev
npm run build    # writes dist/
npm run preview
```

## Files to read first

- `src/App.tsx`: the parts of the page and the shared state
- `src/config/options.ts` and `price.ts`: all options, prices, and dates
- `src/stage/Stage.tsx`: connects the page and the 3D view
- `src/stage/scene.ts`: makes the parts of the keyboard from the configuration
- `src/stage/view.ts`: camera, movement, and drawing
- `src/switches/ForceCurve.tsx`: the `LineChart` with the forces of the switches
- `src/order/OrderSection.tsx`: the steps of the order

## Decisions to keep

- `src/main.tsx` imports `@cofob/design-system-css/index.css` one time. The components do not add CSS.
- The build writes the page into `index.html` (see `vite.config.ts`), so the text and a flat SVG drawing are there before the scripts run. If the browser has no WebGL 2, the drawing stays.
- Values that depend on the visit, such as the shipping date, are not in the HTML file. `useToday` returns them after the first render.
- The configuration is in the query of the address. A link shows the same keyboard. Unknown values are ignored.
- One canvas stays in view while the first three parts of the page scroll. `src/stage/tour.ts` reads the scroll position, and `poses.ts` has the camera for each part.
- The view draws only while something moves, and not outside of the viewport or in a hidden tab. With reduced motion, all changes are immediate.
- The width of the page is `width="wide"` of `AppShell`. The stage and the panel use the same token, so all edges stay aligned.
- On a phone, an `ActionBar` shows the price and opens the summary. On a wide screen it is hidden, because the summary is next to the stage.
- Sound is off at first. A browser allows it only after a click.
- `sendOrder` stands for a server. It keeps the order in `localStorage`. Without a connection it fails, and the form keeps its values.

All sizes, prices, and measurements are invented. `getForce` in `src/switches/switches.ts` calculates the force curves from the values in the table.

## Custom parts

The 3D view with its chapters, the technical drawings, and the sounds. They use the tokens of the design system.

## Components

Accordion, ActionBar, Alert, AppShell, Badge, Button, ButtonGroup, CheckboxGroup, CodeBlock, ConfirmDialog, Container, CopyButton, DescriptionList, Drawer, EmptyState, Figure, Footer, Form, Grid, Heading, IconButton, Inline, Lightbox, LineChart, Link, Navbar, NumberField, Pagination, Prose, RadioGroup, SearchField, Section, SegmentedControl, Select, Skeleton, SkipLink, Slider, Split, Stack, Stat, Stepper, Swatch, Switch, Table, TableEmpty, TableSortHeader, Tabs, TerminalCodeBlock, Text, TextField, ThemeProvider, ThemeToggle, Timeline, ToastProvider, ToastViewport
