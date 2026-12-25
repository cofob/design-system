//! Round times on the axis of a chart.

use jiff::{Timestamp, civil::Date, tz::TimeZone};

const MINUTE: i64 = 60_000;
const HOUR: i64 = 60 * MINUTE;
const DAY: i64 = 24 * HOUR;
const FIXED_STEPS: [i64; 16] = [
    MINUTE,
    2 * MINUTE,
    5 * MINUTE,
    10 * MINUTE,
    15 * MINUTE,
    30 * MINUTE,
    HOUR,
    2 * HOUR,
    3 * HOUR,
    4 * HOUR,
    6 * HOUR,
    12 * HOUR,
    DAY,
    2 * DAY,
    7 * DAY,
    14 * DAY,
];
const MONTH_STEPS: [i64; 11] = [1, 2, 3, 6, 12, 24, 60, 120, 240, 600, 1200];
/// The first Monday after the start of the Unix time, so that weeks start on Monday.
const MONDAY: i64 = 4 * DAY;

/// The smallest part of a time that the text at the axis must show.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum LineChartTimeField {
    Minute,
    Day,
    Month,
    Year,
}

/// The time zone, with times in milliseconds.
pub(super) struct Clock<'a>(pub(super) &'a TimeZone);

impl Clock<'_> {
    /// Milliseconds between UTC and the clock in the time zone.
    fn offset(&self, time: i64) -> i64 {
        Timestamp::from_millisecond(time)
            .map_or(0, |time| i64::from(self.0.to_offset(time).seconds()) * 1000)
    }

    fn local(&self, time: i64) -> i64 {
        time + self.offset(time)
    }

    fn time(&self, local: i64) -> i64 {
        let guess = local - self.offset(local);
        local - self.offset(guess)
    }

    /// Whether the time is the start of a day.
    pub(super) fn is_midnight(&self, time: i64) -> bool {
        self.local(time).rem_euclid(DAY) == 0
    }
}

/// The day of a time in UTC.
fn date(time: i64) -> Date {
    Timestamp::from_millisecond(time)
        .unwrap_or_default()
        .to_zoned_datetime(TimeZone::UTC)
        .date()
}

/// The start of a month in UTC. Months count from the year 0.
fn month_start(month: i64) -> Option<i64> {
    let year = i16::try_from(month.div_euclid(12)).ok()?;
    let month = i8::try_from(month.rem_euclid(12) + 1).ok()?;
    let start = Date::new(year, month, 1)
        .ok()?
        .to_zoned_datetime(TimeZone::UTC)
        .ok()?;
    Some(start.timestamp().as_millisecond())
}

/// Round times between two times, from the shortest step to the longest. They follow the clock of the time zone, also
/// when it changes to summer time. The limit is the largest number of times.
pub(super) fn time_ticks(
    start: i64,
    end: i64,
    zone: &TimeZone,
    limit: f64,
) -> impl Iterator<Item = Vec<(i64, LineChartTimeField)>> + '_ {
    let clock = Clock(zone);
    let (local_start, local_end) = (clock.local(start), clock.local(end));
    let length = (end - start) as f64;
    let collect = move |locals: Vec<i64>, field: &dyn Fn(i64) -> LineChartTimeField| {
        let mut ticks: Vec<_> = locals
            .into_iter()
            .map(|local| (clock.time(local), field(local)))
            .collect();
        ticks.dedup_by_key(|(time, _)| *time);
        ticks.retain(|(time, _)| (start..=end).contains(time));
        ticks
    };
    let steps = FIXED_STEPS
        .into_iter()
        .map(|step| (step, false))
        .chain(MONTH_STEPS.into_iter().map(|step| (step, true)));
    steps.filter_map(move |(step, months)| {
        let size = if months { step * 30 * DAY } else { step };
        if length / size as f64 > limit {
            return None;
        }
        if months {
            let first = date(local_start);
            let first = i64::from(first.year()) * 12 + i64::from(first.month()) - 1;
            let locals = (0..)
                .map_while(|index| month_start(first.div_euclid(step) * step + index * step))
                .take_while(|local| *local <= local_end)
                .collect();
            return Some(collect(locals, &|local| {
                if date(local).month() == 1 {
                    LineChartTimeField::Year
                } else {
                    LineChartTimeField::Month
                }
            }));
        }
        let base = if step % (7 * DAY) == 0 { MONDAY } else { 0 };
        let first = (local_start - base + step - 1).div_euclid(step) * step + base;
        let locals = (0..)
            .map(|index| first + index * step)
            .take_while(|local| *local <= local_end)
            .collect();
        Some(collect(locals, &|local| {
            if step >= DAY || (end - start > DAY && local.rem_euclid(DAY) == 0) {
                LineChartTimeField::Day
            } else {
                LineChartTimeField::Minute
            }
        }))
    })
}
