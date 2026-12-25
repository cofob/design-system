//! Numbers, sizes, and times as text, in English and with the results of the web package.

use gpui::{
    App, Context, ElementId, IntoElement, ParentElement as _, Render, RenderOnce, SharedString,
    Styled as _, Task, Window, div,
};
use jiff::{Timestamp, tz::TimeZone};
use std::time::Duration;

use crate::components::{
    text_flow::TextPart,
    tooltip::{Side, TooltipText, tooltip},
};

/// What a number means.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum NumberStyle {
    #[default]
    Decimal,
    /// 1 is 100%.
    Percent,
    /// The code of the currency, for example `EUR`.
    Currency(&'static str),
}

/// The options of [`format_number`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct NumberFormat {
    pub style: NumberStyle,
    /// Short, for example 1.3M.
    pub compact: bool,
    /// The default is 2 for a currency and 0 for other numbers.
    pub minimum_fraction_digits: Option<usize>,
    /// The default is 3, 0 for a percentage, and 2 for a currency.
    pub maximum_fraction_digits: Option<usize>,
}

/// Which units [`format_bytes`] uses.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum ByteUnits {
    /// Counts by 1000 (kB, MB).
    #[default]
    Decimal,
    /// Counts by 1024 (KiB, MiB).
    Binary,
}

/// The number as text, for example `1,284,300`. Empty for NaN and infinity.
pub fn format_number(value: f64, format: NumberFormat) -> String {
    if !value.is_finite() {
        return String::new();
    }
    let currency = match format.style {
        NumberStyle::Currency(code) => Some(currency(code)),
        _ => None,
    };
    let (least, most) = match (format.style, &currency) {
        (NumberStyle::Decimal, _) => (0, 3),
        (NumberStyle::Percent, _) => (0, 0),
        (NumberStyle::Currency(_), Some((_, digits))) => (*digits, *digits),
        (NumberStyle::Currency(_), None) => (2, 2),
    };
    let (least, most) = match (
        format.minimum_fraction_digits,
        format.maximum_fraction_digits,
    ) {
        (Some(low), Some(high)) => (low.min(high), high),
        (Some(low), None) => (low, most.max(low)),
        (None, Some(high)) => (least.min(high), high),
        (None, None) => (least, most),
    };
    let mut text = value.abs().to_string();
    if format.style == NumberStyle::Percent {
        text = shift(&text, 2);
    }
    let mut suffix = "";
    let number = if format.compact {
        let own_digits =
            format.minimum_fraction_digits.is_some() || format.maximum_fraction_digits.is_some();
        let digits = |text: &str| {
            let whole = text.split('.').next().unwrap_or_default();
            // Two digits that matter, but never less than the whole number.
            match (own_digits, whole) {
                (true, _) => (least, most),
                (false, "0") => (0, 1 + leading_zeros(text)),
                (false, whole) => (0, 2_usize.saturating_sub(whole.len())),
            }
        };
        let units = ["", "K", "M", "B", "T"];
        let mut unit = 0;
        loop {
            let scaled = shift(&text, -3 * unit as i32);
            let (low, high) = digits(&scaled);
            let rounded = round(&scaled, low, high);
            let whole = rounded.split('.').next().unwrap_or_default();
            if whole.len() <= 3 || unit + 1 == units.len() {
                suffix = units[unit];
                break rounded;
            }
            unit += 1;
        }
    } else {
        round(&text, least, most)
    };
    let zero = number.bytes().all(|byte| matches!(byte, b'0' | b'.'));
    let sign = if value.is_sign_negative() && (value != 0. || !zero) {
        "-"
    } else {
        ""
    };
    let symbol = currency.map(|(symbol, _)| symbol).unwrap_or_default();
    let percent = if format.style == NumberStyle::Percent {
        "%"
    } else {
        ""
    };
    format!("{sign}{symbol}{}{suffix}{percent}", grouped(&number))
}

/// A size with at most one decimal place, for example `1.5 MB` or `1.4 MiB`. Empty for NaN and infinity.
pub fn format_bytes(value: f64, units: ByteUnits) -> String {
    if !value.is_finite() {
        return String::new();
    }
    let (base, names) = match units {
        ByteUnits::Decimal => (1000., ["kB", "MB", "GB", "TB", "PB"]),
        ByteUnits::Binary => (1024., ["KiB", "MiB", "GiB", "TiB", "PiB"]),
    };
    let mut amount = value;
    let mut unit = 0;
    // The rounded amount decides, so that 999,999 bytes are 1 MB and not 1,000 kB.
    while unit < names.len() && (amount.abs() * 10.).round() / 10. >= base {
        amount /= base;
        unit += 1;
    }
    let digits = |most| NumberFormat {
        maximum_fraction_digits: Some(most),
        ..Default::default()
    };
    if unit == 0 {
        let number = format_number(amount, digits(0));
        let name = if number == "1" || number == "-1" {
            "byte"
        } else {
            "bytes"
        };
        return format!("{number} {name}");
    }
    format!("{} {}", format_number(amount, digits(1)), names[unit - 1])
}

const MINUTE: i64 = 60_000;
const HOUR: i64 = 60 * MINUTE;
const DAY: i64 = 24 * HOUR;

const RELATIVE_UNITS: [(i64, &str); 6] = [
    (365 * DAY + 6 * HOUR, "year"),
    (30 * DAY + 10 * HOUR + 30 * MINUTE, "month"),
    (7 * DAY, "week"),
    (DAY, "day"),
    (HOUR, "hour"),
    (MINUTE, "minute"),
];

/// The time of a player: minutes and seconds, with hours from one hour.
pub(crate) fn format_playback(value: Duration) -> String {
    let total = value.as_secs();
    let (hours, minutes, seconds) = (total / 3600, total % 3600 / 60, total % 60);
    if hours > 0 {
        format!("{hours}:{minutes:02}:{seconds:02}")
    } else {
        format!("{minutes}:{seconds:02}")
    }
}

/// A duration with its two largest units, for example `2h 5m`, `1.5s`, or `240ms`.
pub fn format_duration(value: Duration) -> String {
    const UNITS: [(u64, &str); 4] = [
        (86_400_000, "d"),
        (3_600_000, "h"),
        (60_000, "m"),
        (1_000, "s"),
    ];
    let round = |value: u64, unit: u64| (value + unit / 2) / unit * unit;
    let total = u64::try_from((value.as_micros() + 500) / 1_000).unwrap_or(u64::MAX / 2);
    if total == 0 {
        return "0s".into();
    }
    if total < 1_000 {
        return format!("{total}ms");
    }
    if round(total, 100) < 60_000 {
        let tenths = round(total, 100) / 100;
        return match tenths % 10 {
            0 => format!("{}s", tenths / 10),
            rest => format!("{}.{rest}s", tenths / 10),
        };
    }
    // Round to the smaller of the two units first: 59 min 59.9 s is 1 hour, not 59 min 60 s.
    let mut index = UNITS.iter().position(|(size, _)| total >= *size);
    index = index.map(|index| index.min(2));
    let mut index = index.unwrap_or(2);
    let mut rounded = round(total, UNITS[index + 1].0);
    while index > 0 && rounded >= UNITS[index - 1].0 {
        index -= 1;
        rounded = round(total, UNITS[index + 1].0);
    }
    let ((size, name), (rest_size, rest_name)) = (UNITS[index], UNITS[index + 1]);
    match rounded % size / rest_size {
        0 => format!("{}{name}", rounded / size),
        rest => format!("{}{name} {rest}{rest_name}", rounded / size),
    }
}

/// The distance to `now` with one unit, for example `5 minutes ago`. Less than a minute is `now`.
pub fn format_relative_time(value: Timestamp, now: Timestamp) -> String {
    let distance = value.as_millisecond() - now.as_millisecond();
    let Some((size, name)) = RELATIVE_UNITS
        .into_iter()
        .find(|(size, _)| distance.abs() >= *size)
    else {
        return "now".into();
    };
    let count = distance.abs() / size;
    let plural = if count == 1 { "" } else { "s" };
    let count = grouped(&count.to_string());
    if distance > 0 {
        format!("in {count} {name}{plural}")
    } else {
        format!("{count} {name}{plural} ago")
    }
}

/// Milliseconds until the text of [`format_relative_time`] changes.
fn relative_time_delay(value: Timestamp, now: Timestamp) -> i64 {
    let elapsed = now.as_millisecond() - value.as_millisecond();
    if elapsed < 0 {
        return match RELATIVE_UNITS.iter().find(|(size, _)| -elapsed >= *size) {
            Some((size, _)) => -elapsed % size + 1,
            None => MINUTE - elapsed,
        };
    }
    let index = RELATIVE_UNITS.iter().position(|(size, _)| elapsed >= *size);
    let size = index.map_or(MINUTE, |index| RELATIVE_UNITS[index].0);
    let larger = match index {
        Some(0) => i64::MAX,
        Some(index) => RELATIVE_UNITS[index - 1].0,
        None => MINUTE,
    };
    ((elapsed / size + 1) * size).min(larger) - elapsed
}

/// Shows how long ago a time is, and keeps the text current. The tooltip has the exact time.
#[derive(IntoElement)]
pub struct RelativeTime {
    id: ElementId,
    value: Timestamp,
    now: Option<Timestamp>,
    time_zone: Option<TimeZone>,
}

impl RelativeTime {
    #[track_caller]
    pub fn new(value: Timestamp) -> Self {
        Self {
            id: ElementId::CodeLocation(*std::panic::Location::caller()),
            value,
            now: None,
            time_zone: None,
        }
    }

    /// The default is the place in the source code. Set it for times that you make in a loop.
    pub fn id(mut self, id: impl Into<ElementId>) -> Self {
        self.id = id.into();
        self
    }

    /// Counts from this time, and the text stays the same. Use it for tests with a fixed time.
    pub fn now(mut self, now: Timestamp) -> Self {
        self.now = Some(now);
        self
    }

    /// The time zone of the exact time. The default is the time zone of the system.
    pub fn time_zone(mut self, time_zone: TimeZone) -> Self {
        self.time_zone = Some(time_zone);
        self
    }

    fn exact(&self) -> String {
        let time_zone = self.time_zone.clone().unwrap_or_else(TimeZone::system);
        self.value
            .to_zoned_datetime(time_zone)
            .strftime("%b %-d, %Y, %-I:%M %p %Z")
            .to_string()
    }
}

impl From<RelativeTime> for TextPart {
    fn from(time: RelativeTime) -> Self {
        let now = time.now.unwrap_or_else(Timestamp::now);
        Self::element(format_relative_time(time.value, now), time)
    }
}

/// The text, which changes on its own.
struct RelativeText {
    value: Timestamp,
    _update: Task<()>,
}

impl RelativeText {
    fn new(value: Timestamp, cx: &Context<Self>) -> Self {
        let update = cx.spawn(async move |this, cx| {
            loop {
                let delay = relative_time_delay(value, Timestamp::now());
                // The clock of the system can change.
                let delay = Duration::from_millis(delay.clamp(50, HOUR) as u64);
                cx.background_executor().timer(delay).await;
                if this.update(cx, |_, cx| cx.notify()).is_err() {
                    return;
                }
            }
        });
        Self {
            value,
            _update: update,
        }
    }
}

impl Render for RelativeText {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        let text = format_relative_time(self.value, Timestamp::now());
        gpui::Text::new("text".into(), text.into())
    }
}

impl RenderOnce for RelativeTime {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let exact: SharedString = self.exact().into();
        let value = self.value;
        let text = match self.now {
            Some(now) => {
                let text = format_relative_time(value, now);
                gpui::Text::new("text".into(), text.into()).into_any_element()
            }
            None => window
                .use_keyed_state(
                    (self.id.clone(), SharedString::from(value.to_string())),
                    cx,
                    |_, cx| RelativeText::new(value, cx),
                )
                .into_any_element(),
        };
        tooltip(
            &self.id,
            div().flex_none().child(text),
            TooltipText {
                text: exact,
                shortcut: None,
                side: Side::Top,
                delay: None,
            },
            false,
            window,
            cx,
        )
    }
}

/// The sign in front of an amount, and its decimal places.
fn currency(code: &str) -> (String, usize) {
    let symbol = match code {
        "EUR" => "€",
        "USD" => "$",
        "GBP" => "£",
        "JPY" => "¥",
        "CNY" => "CN¥",
        "INR" => "₹",
        "KRW" => "₩",
        "AUD" => "A$",
        "CAD" => "CA$",
        "NZD" => "NZ$",
        "BRL" => "R$",
        "MXN" => "MX$",
        "HKD" => "HK$",
        "TWD" => "NT$",
        "ILS" => "₪",
        "VND" => "₫",
        "PHP" => "₱",
        other => return (format!("{other}\u{a0}"), 2),
    };
    let digits = if matches!(code, "JPY" | "KRW" | "VND") {
        0
    } else {
        2
    };
    (symbol.into(), digits)
}

/// Moves the decimal point of a positive number to the right.
fn shift(number: &str, places: i32) -> String {
    let (whole, fraction) = number.split_once('.').unwrap_or((number, ""));
    let digits = format!("{whole}{fraction}");
    let point = whole.len() as i32 + places;
    let text = if point <= 0 {
        format!("0.{}{digits}", "0".repeat(-point as usize))
    } else if point as usize >= digits.len() {
        format!("{digits}{}", "0".repeat(point as usize - digits.len()))
    } else {
        let (whole, fraction) = digits.split_at(point as usize);
        format!("{whole}.{fraction}")
    };
    let (whole, fraction) = text.split_once('.').unwrap_or((&text, ""));
    let (whole, fraction) = (
        whole.trim_start_matches('0'),
        fraction.trim_end_matches('0'),
    );
    let whole = if whole.is_empty() { "0" } else { whole };
    if fraction.is_empty() {
        whole.into()
    } else {
        format!("{whole}.{fraction}")
    }
}

fn leading_zeros(number: &str) -> usize {
    let fraction = number.split_once('.').map_or("", |(_, fraction)| fraction);
    fraction.bytes().take_while(|byte| *byte == b'0').count() + 1
}

/// Rounds the digits of a positive number. A half goes up, unlike in the formatter of Rust.
fn round(number: &str, least: usize, most: usize) -> String {
    let (whole, fraction) = number.split_once('.').unwrap_or((number, ""));
    let up = fraction
        .as_bytes()
        .get(most)
        .is_some_and(|digit| *digit >= b'5');
    let kept = &fraction[..fraction.len().min(most)];
    let mut digits: Vec<u8> = format!("{whole}{kept:0<most$}").into_bytes();
    if up {
        let mut index = digits.len();
        loop {
            if index == 0 {
                digits.insert(0, b'1');
                break;
            }
            index -= 1;
            if digits[index] == b'9' {
                digits[index] = b'0';
            } else {
                digits[index] += 1;
                break;
            }
        }
    }
    let digits = String::from_utf8(digits).expect("digits are text");
    let (whole, fraction) = digits.split_at(digits.len() - most);
    let mut fraction = fraction.to_string();
    while fraction.len() > least && fraction.ends_with('0') {
        fraction.pop();
    }
    if fraction.is_empty() {
        whole.into()
    } else {
        format!("{whole}.{fraction}")
    }
}

/// Puts a comma between thousands.
fn grouped(number: &str) -> String {
    let (whole, fraction) = number.split_at(number.find('.').unwrap_or(number.len()));
    let mut text = String::new();
    for (index, digit) in whole.char_indices() {
        if index > 0 && (whole.len() - index).is_multiple_of(3) {
            text.push(',');
        }
        text.push(digit);
    }
    text + fraction
}

#[cfg(test)]
mod tests {
    use super::*;

    fn number(value: f64) -> String {
        format_number(value, NumberFormat::default())
    }

    // The expected texts come from `Intl.NumberFormat` and from the formatters of the web package.
    #[test]
    fn numbers_match_the_web() {
        assert_eq!(number(1_284_300.), "1,284,300");
        assert_eq!(number(1.0005), "1.001");
        assert_eq!(number(999.9996), "1,000");
        assert_eq!(number(-0.5), "-0.5");
        assert_eq!(number(f64::NAN), "");
        let compact = |value| {
            format_number(
                value,
                NumberFormat {
                    compact: true,
                    ..Default::default()
                },
            )
        };
        assert_eq!(compact(1_284_300.), "1.3M");
        assert_eq!(compact(1_000_000.), "1M");
        assert_eq!(compact(12_345.), "12K");
        assert_eq!(compact(999_999.), "1M");
        assert_eq!(compact(999.), "999");
        assert_eq!(compact(0.0234), "0.023");
        let percent = NumberFormat {
            style: NumberStyle::Percent,
            minimum_fraction_digits: Some(2),
            ..Default::default()
        };
        assert_eq!(format_number(0.9997, percent), "99.97%");
        let currency = |value, code| {
            format_number(
                value,
                NumberFormat {
                    style: NumberStyle::Currency(code),
                    ..Default::default()
                },
            )
        };
        assert_eq!(currency(12.5, "EUR"), "€12.50");
        assert_eq!(currency(-1234.5, "JPY"), "-¥1,235");
        assert_eq!(currency(3., "CHF"), "CHF\u{a0}3.00");
    }

    #[test]
    fn sizes_match_the_web() {
        let decimal = |value| format_bytes(value, ByteUnits::Decimal);
        assert_eq!(decimal(1_536_000.), "1.5 MB");
        assert_eq!(format_bytes(1_536_000., ByteUnits::Binary), "1.5 MiB");
        assert_eq!(decimal(999_999.), "1 MB");
        assert_eq!(decimal(1.), "1 byte");
        assert_eq!(decimal(0.), "0 bytes");
        assert_eq!(decimal(999.), "999 bytes");
        assert_eq!(decimal(5e18), "5,000 PB");
    }

    #[test]
    fn a_player_shows_hours_only_when_it_needs_them() {
        let text = |seconds| format_playback(Duration::from_secs(seconds));
        assert_eq!(text(0), "0:00");
        assert_eq!(text(65), "1:05");
        assert_eq!(text(3_725), "1:02:05");
    }

    #[test]
    fn durations_match_the_web() {
        let text = |milliseconds| format_duration(Duration::from_millis(milliseconds));
        assert_eq!(text(0), "0s");
        assert_eq!(text(240), "240ms");
        assert_eq!(text(1_540), "1.5s");
        assert_eq!(text(59_960), "1m");
        assert_eq!(text(82_000), "1m 22s");
        assert_eq!(text(3_599_900), "1h");
        assert_eq!(text(7_500_000), "2h 5m");
        assert_eq!(text(180_000_000), "2d 2h");
    }

    #[test]
    fn times_match_the_web() {
        let now: Timestamp = "2026-12-23T15:04:00Z".parse().unwrap();
        let text = |value: &str| format_relative_time(value.parse().unwrap(), now);
        assert_eq!(text("2026-12-23T15:03:30Z"), "now");
        assert_eq!(text("2026-12-23T15:03:00Z"), "1 minute ago");
        assert_eq!(text("2026-12-20T12:00:00Z"), "3 days ago");
        assert_eq!(text("2020-12-20T12:00:00Z"), "6 years ago");
        assert_eq!(text("2026-12-25T15:04:00Z"), "in 2 days");
        let delay = |value: &str| relative_time_delay(value.parse().unwrap(), now);
        assert_eq!(delay("2026-12-23T15:03:30Z"), 30_000);
        assert_eq!(delay("2026-12-23T13:34:00Z"), 30 * MINUTE);
        assert_eq!(delay("2026-12-23T15:05:30Z"), 30_001);
    }
}
