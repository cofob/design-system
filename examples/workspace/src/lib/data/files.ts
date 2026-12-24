import { asset } from "$app/paths";
import { daysAgo, minutesAgo } from "$lib/time";
import type { FileKind, StoredFile } from "$lib/types";

/** One value for each hour of a day. */
const readings = Array.from({ length: 24 }, (_, hour) => {
  const temperature = 14 + 5 * Math.sin(((hour - 9) / 24) * 2 * Math.PI);
  const wind = 3 + 2 * Math.sin(hour * 1.3);
  const rain = hour > 2 && hour < 7 ? 0.4 : 0;
  return `${String(hour).padStart(2, "0")}:00,${temperature.toFixed(1)},${wind.toFixed(1)},${rain.toFixed(1)}`;
}).join("\n");

const texts = {
  readings: `time,temperature_c,wind_ms,rain_mm\n${readings}\n`,
  config: `{
  "station": 3,
  "interval": 60,
  "radio": { "channel": 2, "power": 14 },
  "sensors": { "temperature": "0x76", "wind": 4, "rain": 5 }
}
`,
  pins: `#pragma once

#define PIN_WIND 4
#define PIN_RAIN 5
#define PIN_BUZZER 7
#define PIN_RADIO_CS 10
#define PIN_DISPLAY_CS 9
`,
  protocol: `One message has 28 bytes.

0   station number
1   firmware version
2   temperature, 0.1 degrees, signed
4   humidity, percent
5   pressure, 0.1 hPa
7   wind, 0.1 m/s
9   rain pulses since the start
13  battery, mV
15  reserved
26  checksum
`,
};

const media = (
  id: string,
  name: string,
  kind: FileKind,
  size: number,
  author: string,
  at: number,
): StoredFile => ({
  id,
  name,
  kind,
  size,
  author,
  at,
  src: asset(`/files/${name}`),
});

const text = (id: keyof typeof texts, name: string, author: string, at: number): StoredFile => ({
  id,
  name,
  kind: "text",
  size: new Blob([texts[id]]).size,
  author,
  at,
  text: texts[id],
});

export const sampleFiles = (): StoredFile[] => [
  media("wind-tests", "wind-tests.cast", "recording", 704, "jonas", minutesAgo(95)),
  media("buzzer-battery", "buzzer-battery.wav", "audio", 28044, "jonas", daysAgo(1, "13:16")),
  media("buzzer-storm", "buzzer-storm.wav", "audio", 21164, "jonas", daysAgo(1, "13:15")),
  media("temperature-week", "temperature-week.webp", "image", 77036, "mira", daysAgo(2, "09:31")),
  text("protocol", "radio-message.txt", "jonas", daysAgo(3, "17:20")),
  media("test-site", "test-site.webp", "image", 34854, "tomas", daysAgo(3, "18:30")),
  media("flash-station", "flash-station.cast", "recording", 1653, "jonas", daysAgo(3, "16:00")),
  media("anemometer", "anemometer.webm", "video", 151673, "tomas", daysAgo(3, "12:30")),
  media("wind-vane", "wind-vane.webp", "image", 25598, "lena", daysAgo(4, "17:45")),
  text("config", "station-3.json", "jonas", daysAgo(4, "14:05")),
  media("wiring", "wiring.webp", "image", 36708, "mira", daysAgo(5, "10:15")),
  text("pins", "pins.h", "jonas", daysAgo(5, "10:40")),
  text("readings", "readings.csv", "priya", daysAgo(5, "09:14")),
  media("website-station", "website-station.webp", "image", 32680, "priya", daysAgo(5, "09:00")),
  media("case-front", "case-front.webp", "image", 25418, "lena", daysAgo(6, "13:00")),
];
