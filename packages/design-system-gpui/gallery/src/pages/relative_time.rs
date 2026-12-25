use cofob_design_system::{RelativeTime, Text};
use gpui::{App, Div, ParentElement as _, Window};
use jiff::{Timestamp, ToSpan as _, tz::TimeZone};

use crate::example::{example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let backup = *window
        .use_keyed_state("backup", cx, |_, _| Timestamp::now() - 5.minutes())
        .read(cx);

    page(window, cx)
        .child(example(
            "Basic",
            Text::new("Last backup: ").child(RelativeTime::new(backup)),
        ))
        .child(example(
            "Time zone",
            Text::new("Last deployment: ").child(
                RelativeTime::new(backup)
                    .time_zone(TimeZone::get("Europe/Berlin").unwrap_or(TimeZone::UTC)),
            ),
        ))
}
