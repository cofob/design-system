use cofob_design_system::{Tone, UptimeBar, UptimePeriod};
use gpui::{App, Div, ParentElement as _, Window};
use jiff::{ToSpan as _, civil::date};

use crate::example::{page, wide_example};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let up = |label: &'static str| UptimePeriod::new(label, "Operational").tone(Tone::Success);
    let week = [
        up("Monday"),
        up("Tuesday"),
        UptimePeriod::new("Wednesday", "Degraded").tone(Tone::Warning),
        up("Thursday"),
        UptimePeriod::new("Friday", "Down").tone(Tone::Danger),
        up("Saturday"),
        up("Sunday"),
    ];
    let days = (0..90).map(|index| {
        let day = date(2026, 9, 1).saturating_add(index.days());
        let label = day.strftime("%b %-d, %Y").to_string();
        match index {
            0 => UptimePeriod::new(label, "No data"),
            41 => UptimePeriod::new(label, "Degraded")
                .tone(Tone::Warning)
                .description("slow responses for 25 minutes"),
            72 => UptimePeriod::new(label, "Down")
                .tone(Tone::Danger)
                .description("14 minutes"),
            _ => UptimePeriod::new(label, "Operational").tone(Tone::Success),
        }
    });
    let hours = [
        up("09:00"),
        up("10:00"),
        UptimePeriod::new("11:00", "Maintenance").tone(Tone::Info),
        up("12:00"),
    ];
    page(window, cx)
        .child(wide_example("Basic", UptimeBar::new("basic", "API", week)))
        .child(wide_example(
            "90 days",
            UptimeBar::new("days", "Website", days).value_label("99.97%"),
        ))
        .child(wide_example(
            "Summary",
            UptimeBar::new("summary", "Database", hours).summary("One hour of maintenance today"),
        ))
}
