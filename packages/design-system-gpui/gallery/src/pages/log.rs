use cofob_design_system::{Button, Gap, Log, LogLine, LogTone, Panel, PanelPadding, Stack};
use gpui::{App, Div, ParentElement as _, Styled as _, Window, div, rems};
use jiff::tz::{TimeZone, offset};

use crate::example::{page, wide_example};

fn server() -> Vec<LogLine> {
    [
        ("2026-07-14T08:41:07Z", "info", "Listening on port 8080"),
        ("2026-07-14T08:41:09Z", "debug", "Connected to the database"),
        ("2026-07-14T08:42:30Z", "warn", "The queue has 1200 jobs"),
        (
            "2026-07-14T08:42:31Z",
            "error",
            "Could not send the email to anna@example.com",
        ),
    ]
    .into_iter()
    .zip(1..)
    .map(|((time, level, text), id)| {
        LogLine::new(id, text)
            .time(time.parse().expect("a valid time"))
            .level(level)
    })
    .collect()
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let count = window.use_keyed_state("count", cx, |_, _| 12_u64);
    let copied: Vec<_> = (0..*count.read(cx))
        .map(|index| LogLine::new(index, format!("Copied file {}", index + 1)))
        .collect();

    page(window, cx)
        .child(wide_example(
            "Basic",
            Log::new("server", "Server log").lines(server()),
        ))
        .child(wide_example(
            "New lines",
            Stack::new()
                .gap(Gap::Md)
                .child(
                    Log::new("files", "Copied files")
                        .max_height(rems(10.))
                        .lines(copied),
                )
                .child(
                    div()
                        .flex()
                        .child(
                            Button::new("copy", "Copy a file")
                                .on_click(move |_, _, cx| count.update(cx, |count, _| *count += 1)),
                        ),
                ),
        ))
        .child(wide_example(
            "Search",
            Log::new("search", "Log with search results")
                .query("email")
                .lines(server()),
        ))
        .child(wide_example(
            "Command output",
            div().h(rems(12.)).child(
                Panel::new("console")
                    .title("Console")
                    .padding(PanelPadding::None)
                    .scrollable(false)
                    .child(Log::new("output", "Output").announce(true).lines(vec![
                        LogLine::new(1, "> npm run build").tone(LogTone::Muted),
                        LogLine::new(2, "Built 214 files in 3 s"),
                        LogLine::new(3, "The image cover.png is larger than 1 MB")
                            .tone(LogTone::Warning),
                        LogLine::new(4, "> npm run deploy").tone(LogTone::Muted),
                        LogLine::new(5, "The token has expired").tone(LogTone::Danger),
                    ])),
            ),
        ))
        .child(wide_example(
            "Time zone",
            Log::new("zone", "Log with the time in Tokyo")
                .time_zone(TimeZone::fixed(offset(9)))
                .lines(server()),
        ))
}
