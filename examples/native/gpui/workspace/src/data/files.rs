//! The files of the first data.

use std::f64::consts::TAU;

use jiff::Timestamp;

use super::media;
use crate::{
    format::Format,
    types::{FileKind, StoredFile},
};

const CONFIG: &str = r#"{
  "station": 3,
  "interval": 60,
  "radio": { "channel": 2, "power": 14 },
  "sensors": { "temperature": "0x76", "wind": 4, "rain": 5 }
}
"#;

const PINS: &str = "#pragma once

#define PIN_WIND 4
#define PIN_RAIN 5
#define PIN_BUZZER 7
#define PIN_RADIO_CS 10
#define PIN_DISPLAY_CS 9
";

const PROTOCOL: &str = "One message has 28 bytes.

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
";

/// One row for each hour of a day.
fn readings() -> String {
    let rows = (0..24).map(|hour| {
        let time = f64::from(hour);
        let temperature = 14. + 5. * ((time - 9.) / 24. * TAU).sin();
        let wind = 3. + 2. * (time * 1.3).sin();
        let rain = if (3..7).contains(&hour) { 0.4 } else { 0. };
        format!("{hour:02}:00,{temperature:.1},{wind:.1},{rain:.1}\n")
    });
    let rows: String = rows.collect();
    format!("time,temperature_c,wind_ms,rain_mm\n{rows}")
}

pub fn files(format: &Format) -> Vec<StoredFile> {
    let file = |id: &'static str, name: &'static str, kind, author: &'static str, at: Timestamp| {
        StoredFile {
            id: id.into(),
            name: name.into(),
            kind,
            size: media::content(id).map_or(0, |bytes| bytes.len() as u64),
            author: author.into(),
            at,
            text: None,
            path: None,
        }
    };
    let text = |id, name, author, at, text: String| StoredFile {
        size: text.len() as u64,
        text: Some(text.into()),
        ..file(id, name, FileKind::Text, author, at)
    };
    let ago = |days, time| format.days_ago(days, time);
    use FileKind::{Audio, Image, Recording, Video};
    vec![
        file(
            "wind-tests",
            "wind-tests.cast",
            Recording,
            "jonas",
            format.minutes_ago(95),
        ),
        file(
            "buzzer-battery",
            "buzzer-battery.wav",
            Audio,
            "jonas",
            ago(1, (13, 16)),
        ),
        file(
            "buzzer-storm",
            "buzzer-storm.wav",
            Audio,
            "jonas",
            ago(1, (13, 15)),
        ),
        file(
            "temperature-week",
            "temperature-week.webp",
            Image,
            "mira",
            ago(2, (9, 31)),
        ),
        text(
            "protocol",
            "radio-message.txt",
            "jonas",
            ago(3, (17, 20)),
            PROTOCOL.into(),
        ),
        file(
            "test-site",
            "test-site.webp",
            Image,
            "tomas",
            ago(3, (18, 30)),
        ),
        file(
            "flash-station",
            "flash-station.cast",
            Recording,
            "jonas",
            ago(3, (16, 0)),
        ),
        file(
            "anemometer",
            "anemometer.webm",
            Video,
            "tomas",
            ago(3, (12, 30)),
        ),
        file(
            "wind-vane",
            "wind-vane.webp",
            Image,
            "lena",
            ago(4, (17, 45)),
        ),
        text(
            "config",
            "station-3.json",
            "jonas",
            ago(4, (14, 5)),
            CONFIG.into(),
        ),
        file("wiring", "wiring.webp", Image, "mira", ago(5, (10, 15))),
        text("pins", "pins.h", "jonas", ago(5, (10, 40)), PINS.into()),
        text(
            "readings",
            "readings.csv",
            "priya",
            ago(5, (9, 14)),
            readings(),
        ),
        file(
            "website-station",
            "website-station.webp",
            Image,
            "priya",
            ago(5, (9, 0)),
        ),
        file(
            "case-front",
            "case-front.webp",
            Image,
            "lena",
            ago(6, (13, 0)),
        ),
    ]
}
