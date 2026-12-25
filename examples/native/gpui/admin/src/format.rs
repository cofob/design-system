use std::time::Duration;

use cofob_design_system::{
    ByteUnits, NumberFormat, NumberStyle, RelativeTime, format_bytes, format_duration,
    format_number,
};
use gpui::ElementId;
use jiff::{Timestamp, tz::TimeZone};

use crate::server::Clock;

/// Texts for numbers and times, with the time zone from the account page.
#[derive(Clone)]
pub struct Format {
    pub time_zone: TimeZone,
    pub clock: Clock,
}

pub fn number(value: impl Into<f64>) -> String {
    format_number(value.into(), NumberFormat::default())
}

/// A short number, such as 1.3M.
pub fn compact(value: impl Into<f64>) -> String {
    let format = NumberFormat {
        compact: true,
        maximum_fraction_digits: Some(1),
        ..NumberFormat::default()
    };
    format_number(value.into(), format)
}

pub fn percent(value: f64, digits: usize) -> String {
    let format = NumberFormat {
        style: NumberStyle::Percent,
        minimum_fraction_digits: Some(digits),
        maximum_fraction_digits: Some(digits),
        ..NumberFormat::default()
    };
    format_number(value, format)
}

pub fn bytes(value: u64) -> String {
    format_bytes(value as f64, ByteUnits::Decimal)
}

pub fn memory(megabytes: u32) -> String {
    format_bytes(f64::from(megabytes) * 1024. * 1024., ByteUnits::Binary)
}

/// The time between two moments, such as `1m 22s`.
pub fn duration(from: Timestamp, to: Timestamp) -> String {
    format_duration(to.duration_since(from).unsigned_abs())
}

pub fn minutes(value: u32) -> String {
    format_duration(Duration::from_secs(u64::from(value) * 60))
}

impl Format {
    fn text(&self, time: Timestamp, format: &str) -> String {
        time.to_zoned_datetime(self.time_zone.clone())
            .strftime(format)
            .to_string()
    }

    pub fn day(&self, time: Timestamp) -> String {
        self.text(time, "%B %-d")
    }

    pub fn hour(&self, time: Timestamp) -> String {
        self.text(time, "%b %-d, %-I:%M %p")
    }

    pub fn date_time(&self, time: Timestamp) -> String {
        self.text(time, "%b %-d, %Y, %-I:%M %p")
    }

    /// How long ago a time is.
    pub fn ago(&self, id: impl Into<ElementId>, time: Timestamp) -> RelativeTime {
        let text = RelativeTime::new(time)
            .id(id)
            .time_zone(self.time_zone.clone());
        match self.clock.0 {
            Some(now) => text.now(now),
            None => text,
        }
    }
}
