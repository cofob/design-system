# observatory

The site of a small observatory with public observing nights. The first page has a map of the real sky for each date and time from 2000 to 2049. Visitors look around, find objects, and book a night.

## Run

```sh
npm run dev
npm run build    # writes build/
npm run preview
```

## Files to read first

- `src/routes/+layout.svelte`: the frame of the site and the shared state
- `src/lib/map/sky.svelte.ts`: time, camera, and selected object. All parts of the first page use this state.
- `src/lib/map/renderer.ts`: draws the map on a canvas
- `src/lib/sky/`: positions of the Sun, the Moon, the planets, and the stars
- `src/lib/tonight/AltitudeChart.svelte`: the `LineChart` that shows and sets the time
- `src/lib/nights/`: calendar, forecast, and booking

## How exact the sky is

| Object  | Source                                                               | Error                                  |
| ------- | -------------------------------------------------------------------- | -------------------------------------- |
| Sun     | Low-precision formula of the Astronomical Almanac                    | 0.01°                                  |
| Moon    | The largest terms of the series in _Astronomical Algorithms_ (Meeus) | about 0.1°                             |
| Planets | _Approximate Positions of the Planets_ (Standish, JPL), 1800 to 2050 | less than 0.1°                         |
| Stars   | Bright Star Catalogue, 5th edition, moved to the equinox of 2027     | 0.3° in 2000 and 2049, 0.01° near 2027 |

The map ignores the refraction of the air, which is 0.5° at the horizon. The Moon is larger than in the sky, so that its phase is visible. The Milky Way is noise with the bright and dark areas at their real places.

## Decisions to keep

- `src/routes/+layout.svelte` imports `@cofob/design-system-css/index.css` one time. The components do not add CSS.
- All pages are prerendered. The build does not know the time of the visit, so everything with a date starts as a skeleton and appears after the first render.
- All times are the clock of the observatory (`Europe/London`), not of the visitor. A night has the date of its evening and goes from noon to noon.
- The near hill on the map has the color of the page, so the page starts where the sky ends. In red light, the section has other values for the color tokens.
- The map draws one picture for each change, and nothing outside of the viewport or in a hidden tab. With reduced motion, the camera jumps, and the time moves in steps of ten minutes.
- The buttons, the search, the table, and "The sky as text" do everything that the mouse can do on the map.
- The width of the page is `width="wide"` of `AppShell`. The panel on the map uses the same token.
- The controls of the map have the class `cf-screen-only`, so they are not on paper.
- `loadForecast` and `Bookings` stand for a server. The bookings are in `localStorage`. Without a connection both fail, and the page offers another try.

The observatory, the nights, the weather, and the places are invented. The eclipses and conjunctions on the page of past nights took place.

## Custom parts

The map, the moon phases, the road map, the view through the eyepiece, and the six pictures. They use the tokens of the design system.

## Components

Accordion, Alert, AppShell, Badge, Button, ButtonGroup, Calendar, CheckboxGroup, Combobox, ConfirmDialog, Container, DateField, DescriptionList, Dialog, Disclosure, EmptyState, Figure, Footer, Form, FormatNumber, Grid, Heading, IconButton, Inline, Lightbox, LineChart, Link, List, Meter, Navbar, NumberField, Pagination, Panel, Popover, RadioGroup, RelativeTime, Section, SegmentedControl, Select, Skeleton, SkipLink, Slider, Split, Stack, Stat, StatusIndicator, Switch, Table, TableEmpty, TableSortHeader, Tabs, Text, TextField, Textarea, ThemeProvider, ThemeScript, ThemeToggle, TimeField, Timeline, ToastProvider, ToggleGroup, VisuallyHidden
