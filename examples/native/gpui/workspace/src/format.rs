use cofob_design_system::{ByteUnits, RelativeTime, format_bytes};
use gpui::{ElementId, SharedString};
use jiff::{
    SignedDuration, Timestamp, ToSpan as _,
    civil::{Date, Time},
    tz::TimeZone,
};

/// Texts for times, and times for the first data.
#[derive(Clone)]
pub struct Format {
    pub time_zone: TimeZone,
    pub now: Timestamp,
    /// The time does not move in the tests.
    pub fixed: bool,
}

pub fn bytes(value: u64) -> String {
    format_bytes(value as f64, ByteUnits::Decimal)
}

impl Format {
    fn text(&self, time: Timestamp, format: &str) -> String {
        time.to_zoned_datetime(self.time_zone.clone())
            .strftime(format)
            .to_string()
    }

    /// Such as `Friday, December 25`.
    pub fn today(&self) -> String {
        self.text(self.now, "%A, %B %-d")
    }

    pub fn date_time(&self, time: Timestamp) -> String {
        self.text(time, "%b %-d, %Y, %-I:%M %p")
    }

    /// How long ago a time is.
    pub fn ago(&self, id: impl Into<ElementId>, time: Timestamp) -> RelativeTime {
        let text = RelativeTime::new(time)
            .id(id)
            .time_zone(self.time_zone.clone());
        if self.fixed { text.now(self.now) } else { text }
    }

    fn date(&self) -> Date {
        self.now.to_zoned_datetime(self.time_zone.clone()).date()
    }

    /// The ISO date in this number of days.
    pub fn date_in(&self, days: i32) -> SharedString {
        let date = self.date().saturating_add(days.days());
        date.to_string().into()
    }

    pub fn minutes_ago(&self, minutes: i64) -> Timestamp {
        self.now - SignedDuration::from_mins(minutes)
    }

    /// The first data move with the calendar, so they are always recent.
    pub fn days_ago(&self, days: i32, (hour, minute): (i8, i8)) -> Timestamp {
        let date = self.date().saturating_sub(days.days());
        let time = date.to_datetime(Time::constant(hour, minute, 0, 0));
        time.to_zoned_datetime(self.time_zone.clone())
            .map_or(self.now, |time| time.timestamp())
    }
}

/// An ISO date as `Dec 25`.
pub fn day(date: &str) -> String {
    date.parse::<Date>()
        .map_or_else(|_| date.into(), |date| date.strftime("%b %-d").to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn times_follow_the_calendar() {
        let format = Format {
            time_zone: TimeZone::UTC,
            now: "2026-07-20T09:41:00Z".parse().unwrap(),
            fixed: true,
        };
        assert_eq!(format.today(), "Monday, July 20");
        assert_eq!(format.date_in(12), "2026-08-01");
        assert_eq!(day(&format.date_in(-20)), "Jun 30");
        let time = format.days_ago(1, (16, 10));
        assert_eq!(format.date_time(time), "Jul 19, 2026, 4:10 PM");
    }
}
