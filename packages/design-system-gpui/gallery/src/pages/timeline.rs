use cofob_design_system::{Icon, Link, Timeline, TimelineItem, Tone};
use gpui::{App, Div, ParentElement as _, Window};

use crate::{
    example::{column, example, page},
    icons,
};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let basic = Timeline::new("deployment", "Deployment")
        .item(TimelineItem::new("Build started").time("09:00"))
        .item(
            TimelineItem::new("Deployed")
                .time("09:04")
                .body("The new version is live."),
        );
    let tones = Timeline::new("incident", "Incident")
        .item(TimelineItem::new("Incident created"))
        .item(TimelineItem::new("Assigned to Alex").tone(Tone::Accent))
        .item(TimelineItem::new("Cause found").tone(Tone::Info))
        .item(TimelineItem::new("Slow responses").tone(Tone::Warning))
        .item(TimelineItem::new("Service down").tone(Tone::Danger))
        .item(TimelineItem::new("Resolved").tone(Tone::Success));
    let markers = Timeline::new("order", "Order")
        .item(TimelineItem::new("Packed").icon(Icon::new(icons::PACKAGE)))
        .item(
            TimelineItem::new("Sent")
                .icon(Icon::new(icons::TRUCK))
                .tone(Tone::Success)
                .tone_label("Current step"),
        )
        .item(TimelineItem::new("Delivery").marker("3"));
    let releases = Timeline::new("releases", "Releases")
        .item(
            TimelineItem::new("Version 2.0")
                .tone(Tone::Accent)
                .body(Link::new("notes", "Release notes").href("https://cofob.dev")),
        )
        .item(TimelineItem::new("Version 1.0"));

    page(window, cx)
        .child(example("Basic", column(0.).child(basic)))
        .child(example("Tones", column(0.).child(tones)))
        .child(example("Markers", column(0.).child(markers)))
        .child(example("Custom content", column(0.).child(releases)))
}
