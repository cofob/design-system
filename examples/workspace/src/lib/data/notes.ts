import { asset } from "$app/paths";
import { daysAgo } from "$lib/time";
import type { Note } from "$lib/types";
import { YOU } from "./people";

const newStation = `Time: about 40 minutes for one station. You need the parts from [Parts for one station](#note/parts).

## Before you start

- [ ] Case with display window
- [ ] Board with connectors
- [ ] Full battery
- [ ] USB cable

Write the station number on the inside of the case. The number is also in the configuration.

## Install the firmware

Connect the board with the USB cable, and then run:

\`\`\`sh
make flash PORT=/dev/ttyUSB0
make monitor
\`\`\`

The monitor must show the station number and the first values. The recording [flash-station.cast](#file/flash-station) shows a complete run.

### If the port is missing

1. Try another cable. Some cables have no data lines.
2. Hold the button \`BOOT\` while you connect the board.

## Connect the sensors

| Sensor | Connector | Pin |
| --- | --- | --- |
| Temperature | J2 | I2C |
| Wind | J3 | 4 |
| Rain | J4 | 5 |

![Wiring of the board and the sensors](${asset("/files/wiring.webp")})

## Test

### Wind

Turn the sensor by hand. The value must change after one second.

### Rain

Move the gauge ten times. The value must be 2.0 mm.

### Radio

Go 100 m away and look at the page of the station. A new value must come each minute.

## Close the case

Tighten the four screws in a cross pattern. Do not use a power tool: the plastic breaks at 1.2 Nm.
`;

const decisions = `## Case

Two drafts are possible:

| | Draft A | Draft B |
| --- | --- | --- |
| Weight | 310 g | 265 g |
| Print time | 9 h | 7 h |
| Water after 24 h of rain | none | 2 drops |

Draft A is heavier, but it stays dry. We choose on the next meeting.

## Radio

Each station sends 28 bytes. One message each 5 minutes is enough for the chart, and the battery lasts 11 weeks.

## Sun cover

The sensor inside the case shows up to 3 °C too much at noon. A white cover with an air gap of 10 mm solves this. Mira compares both for two days.
`;

const parts = `| Part | Pieces | Price |
| --- | --- | --- |
| Board | 1 | 11.40 |
| Temperature sensor | 1 | 4.20 |
| Bearing 624-2RS | 1 | 1.90 |
| Magnet 4 × 3 mm | 1 | 0.30 |
| Connector, 4 pins | 3 | 0.45 |
| Screw M3 × 12, steel | 8 | 0.06 |
| Battery 18650 | 1 | 5.80 |
| Plastic for the case | 310 g | 6.20 |

One station costs about 32 without the mast.

The shop for the bearings needs four days.
`;

export function sampleNotes(): Note[] {
  const note = (
    id: string,
    title: string,
    tags: string[],
    author: string,
    updatedAt: number,
    body: string,
  ): Note => ({
    id,
    title,
    tags,
    author,
    updatedAt,
    body,
    versions: [],
  });

  return [
    {
      ...note("decisions", "Decisions", ["plan", "case"], YOU, daysAgo(1, "16:10"), decisions),
      versions: [
        {
          id: "decisions-2",
          at: daysAgo(2, "10:00"),
          author: "mira",
          title: "Decisions",
          body: decisions.slice(0, decisions.indexOf("## Sun cover")),
        },
        {
          id: "decisions-1",
          at: daysAgo(5, "17:30"),
          author: YOU,
          title: "Case",
          body: decisions.slice(0, decisions.indexOf("## Radio")),
        },
      ],
    },
    note(
      "new-station",
      "Prepare a new station",
      ["guide", "firmware"],
      "jonas",
      daysAgo(3, "15:50"),
      newStation,
    ),
    note("parts", "Parts for one station", ["hardware", "plan"], "mira", daysAgo(6, "10:04"), parts),
    note(
      "test-site",
      "Test site at the river",
      ["field"],
      "tomas",
      daysAgo(2, "08:39"),
      `![Map with the points A, B, and C](${asset("/files/test-site.webp")})

- **A**: station 3, next to the reference station
- **B**: station 4, now 12 m behind the shed
- **C**: free. The road makes the values too high in summer.

The gate closes at 20:00. The key is with the neighbor in house 4.

## Visits

1. Friday: both stations installed
2. Saturday: sun cover, new battery, move station 4
`,
    ),
    note(
      "website-texts",
      "Texts for the website",
      ["website"],
      YOU,
      daysAgo(1, "09:02"),
      `## Start page

Weather at the river, measured by five small stations. The values are new each 5 minutes.

## Page of a station

The station stands 2 m above the ground. The wind is an average of 10 minutes.

## No data

This station sends no data. The last value is from 14:20.
`,
    ),
    note(
      "battery",
      "Battery measurements",
      ["hardware", "firmware"],
      "mira",
      daysAgo(4, "12:00"),
      `| Interval | Average current | Time with one battery |
| --- | --- | --- |
| 1 minute | 4.8 mA | 4 weeks |
| 5 minutes | 1.7 mA | 11 weeks |
| 15 minutes | 1.1 mA | 17 weeks |

The display uses 0.6 mA all the time. Below 3.3 V the station stops the radio and sounds the buzzer.
`,
    ),
    note(
      "meeting",
      "Meeting on Monday",
      ["plan"],
      "lena",
      daysAgo(6, "11:30"),
      `- [x] Five boards arrived
- [x] Lena prints cases for stations 3 and 4
- [x] Tomas takes two stations to the river
- [ ] Order bearings
- [ ] Texts for the website

Next meeting: final case.
`,
    ),
  ];
}
