import { asset } from "$app/paths";
import { daysAgo, minutesAgo } from "$lib/time";
import type { ChannelId, Message } from "$lib/types";
import { YOU } from "./people";

type Row = [author: string, at: number, text: string, extra?: Partial<Message>];

const general: Row[] = [
  ["mira", daysAgo(6, "09:12"), "Good morning. The five boards arrived, and all of them start."],
  [YOU, daysAgo(6, "09:15"), "Great. Then we can build stations 3 to 5 this week."],
  ["lena", daysAgo(6, "09:21"), "I need two days for the cases. The printer makes one case in nine hours."],
  ["tomas", daysAgo(6, "09:40"), "I go to the river on Friday. I can take two stations with me."],
  [
    YOU,
    daysAgo(6, "09:42"),
    "Please write the list of parts before that. I started a note: [Parts for one station](#note/parts)",
  ],
  ["mira", daysAgo(6, "10:05"), "Added the connectors and the screws."],
  ["priya", daysAgo(4, "14:02"), "The page can show five stations now. Until Friday it uses sample data."],
  ["jonas", daysAgo(4, "14:10"), "Station 3 sends real data since this morning. You can use it."],
  ["priya", daysAgo(4, "14:11"), "", { sticker: "034" }],
  [
    "tomas",
    daysAgo(3, "18:30"),
    "Stations 3 and 4 are at the river. Photos are difficult in the rain, so here is a map.",
    { files: ["test-site"] },
  ],
  ["mira", daysAgo(3, "18:34"), "Is station 4 under the trees? The wind will be too low there."],
  ["tomas", daysAgo(3, "18:41"), "No, it is point B in the map. The trees are 40 m away."],
  ["lena", daysAgo(2, "11:00"), "I am not here on Thursday."],
  [
    YOU,
    daysAgo(1, "16:20"),
    "Tomorrow at 15:00 we choose the final case. Read [Decisions](#note/decisions) before the meeting.",
  ],
  ["jonas", daysAgo(1, "16:24"), "I will be there."],
  [
    "mira",
    minutesAgo(48),
    "@Alex, can you order the bearings today? The shop needs four days. The number is in [Parts for one station](#note/parts).",
  ],
  ["lena", minutesAgo(41), "Four bearings are enough. I have one from the first station."],
];

const hardware: Row[] = [
  [
    "lena",
    daysAgo(6, "13:00"),
    "First drawing of the case. The window is for the display.",
    { files: ["case-front"] },
  ],
  [
    "mira",
    daysAgo(6, "13:20"),
    "The board is 98 mm wide, so 120 mm is good. Can the slots be on the side with less rain?",
  ],
  ["lena", daysAgo(6, "13:26"), "Yes. They point down, and there is a rib behind each slot."],
  [
    "mira",
    daysAgo(5, "10:15"),
    "New wiring. The rain gauge moved from pin 6 to pin 5.",
    { files: ["wiring"] },
  ],
  [
    "jonas",
    daysAgo(5, "10:18"),
    "Thanks. Pin 6 starts high after a reset, so this was a wrong count each time.",
  ],
  [
    "lena",
    daysAgo(4, "17:45"),
    "The wind vane turns easily now. The magnet has its own holder.",
    { files: ["wind-vane"] },
  ],
  [YOU, daysAgo(4, "17:50"), "How do we replace the bearing?"],
  [
    "lena",
    daysAgo(4, "17:58"),
    "1. Remove the vane.\n2. Turn the station over.\n3. Press the bearing out from below with a 6 mm rod.",
  ],
  [
    "mira",
    daysAgo(2, "09:30"),
    "The temperature is 3 °C too high at noon. The sun heats the case, and the sensor is inside.",
  ],
  [
    "mira",
    daysAgo(2, "09:31"),
    "Blue is the station, gray is the reference.",
    { files: ["temperature-week"] },
  ],
  [
    "lena",
    daysAgo(2, "09:44"),
    "I can make a white cover with an air gap of 10 mm. It needs three hours to print.",
  ],
  [YOU, daysAgo(2, "09:47"), "Please do that. I made a task for it: [Print a sun cover](#task/sun-cover)"],
  ["lena", daysAgo(1, "15:10"), "The cover is ready. Tomas can add it to station 3 on the next visit."],
];

const firmware: Row[] = [
  ["jonas", daysAgo(5, "11:00"), "Version 0.8.1 counts the rain. One pulse is 0.2 mm."],
  ["mira", daysAgo(5, "11:04"), "Does the count survive a reset?"],
  [
    "jonas",
    daysAgo(5, "11:09"),
    "Yes. The station writes it to the memory each hour:\n\n```c\nvoid save_rain(void) {\n  if (minutes % 60 == 0) {\n    eeprom_write(ADDR_RAIN, rain_pulses);\n  }\n}\n```",
  ],
  [YOU, daysAgo(5, "11:12"), "One hour is long. Can we lose the rain of a storm?"],
  [
    "jonas",
    daysAgo(5, "11:20"),
    "Up to one hour of it. The memory accepts about 100,000 writes, so a write each minute is too much. I can write after each 10 pulses.",
  ],
  [YOU, daysAgo(5, "11:21"), "Good idea."],
  ["jonas", daysAgo(3, "16:00"), "How to put the firmware on a new station:", { files: ["flash-station"] }],
  ["jonas", daysAgo(3, "16:02"), "The steps are also in [Prepare a new station](#note/new-station)."],
  ["mira", daysAgo(1, "10:30"), "The buzzer needs two sounds: one for a storm and one for a low battery."],
  [
    "jonas",
    daysAgo(1, "13:15"),
    "First version of the storm sound:",
    { voice: { src: asset("/files/buzzer-storm.wav"), seconds: 2.6 } },
  ],
  [
    "jonas",
    daysAgo(1, "13:16"),
    "And the battery:",
    { voice: { src: asset("/files/buzzer-battery.wav"), seconds: 3.5 } },
  ],
  ["mira", daysAgo(1, "13:30"), "The second one is good. The first one is too short for a storm :storm:"],
  [
    "jonas",
    minutesAgo(95),
    "The wind sensor test is complete. Short pulses are ignored now.",
    { files: ["wind-tests"] },
  ],
  ["jonas", minutesAgo(93), "The limit is `2 ms`. A real pulse at 40 m/s takes 12 ms."],
  [
    "jonas",
    minutesAgo(20),
    "@Alex, is it OK if stations send data each 5 minutes? The battery then lasts 11 weeks, not 4.",
  ],
];

const website: Row[] = [
  [
    "priya",
    daysAgo(5, "09:00"),
    "Plan for the page of one station: three values, a chart for 24 hours, and a table.",
    { files: ["website-station"] },
  ],
  [YOU, daysAgo(5, "09:10"), "Can visitors download the values?"],
  ["priya", daysAgo(5, "09:14"), "Yes, as CSV. Example:", { files: ["readings"] }],
  [
    "mira",
    daysAgo(5, "09:30"),
    "Please show the time of the last value. A station without radio looks normal now.",
  ],
  ["priya", daysAgo(5, "09:33"), 'Done. After 30 minutes without data, the page says "No data since 14:20".'],
  [
    "priya",
    daysAgo(2, "12:00"),
    "These colors are for the wind:\n\n| Speed | Color |\n| --- | --- |\n| Less than 5 m/s | gray |\n| 5 to 14 m/s | blue |\n| 15 m/s or more | red |",
  ],
  [
    "tomas",
    daysAgo(2, "12:20"),
    "On my phone the chart is hard to read in the sun. Can the lines be thicker?",
  ],
  ["priya", daysAgo(2, "12:31"), "They are 3 px wide now. Try it on the next visit :sun:"],
  [YOU, daysAgo(1, "09:05"), "The texts for the page are in [Texts for the website](#note/website-texts)."],
  ["priya", daysAgo(1, "09:20"), "Thank you. I will add them today."],
];

const fieldTests: Row[] = [
  ["tomas", daysAgo(3, "12:10"), "Station 3 is at point A, and station 4 is at point B. Both send data."],
  [
    "tomas",
    daysAgo(3, "12:30"),
    "The wind sensor starts to turn at about 0.8 m/s.",
    { files: ["anemometer"] },
  ],
  ["mira", daysAgo(3, "12:45"), "The first version needed 1.5 m/s. The new bearing helps."],
  ["tomas", daysAgo(2, "08:00"), "Night at the river: 9.4 °C, 11 mm of rain, no errors :rain:"],
  ["jonas", daysAgo(2, "08:15"), "Station 4 sent two values late. The signal is weak behind the shed."],
  [
    "tomas",
    daysAgo(2, "08:40"),
    "I can move it 5 m to the left. See [Test site at the river](#note/test-site).",
  ],
  [YOU, daysAgo(1, "17:00"), "When is the next visit?"],
  ["tomas", daysAgo(1, "17:30"), "On Saturday. I take the sun cover and a new battery."],
];

const rows: Record<ChannelId, Row[]> = { general, hardware, firmware, website, "field-tests": fieldTests };

export function sampleMessages(): Message[] {
  return Object.entries(rows).flatMap(([channel, list]) =>
    list.map(([author, at, text, extra], index) => ({
      id: `${channel}-${index + 1}`,
      channel: channel as ChannelId,
      author,
      at,
      text,
      ...(author === YOU ? { status: "sent" as const } : {}),
      ...extra,
    })),
  );
}
