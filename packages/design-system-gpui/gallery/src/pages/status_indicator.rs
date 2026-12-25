use cofob_design_system::{Gap, Stack, StatusIndicator, Tone};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let tones = Stack::new()
        .gap(Gap::Sm)
        .child(StatusIndicator::new("Paused"))
        .child(StatusIndicator::new("Selected").tone(Tone::Accent))
        .child(StatusIndicator::new("Maintenance").tone(Tone::Info))
        .child(StatusIndicator::new("Operational").tone(Tone::Success))
        .child(StatusIndicator::new("Degraded").tone(Tone::Warning))
        .child(StatusIndicator::new("Down").tone(Tone::Danger));

    page(window, cx)
        .child(example(
            "Basic",
            StatusIndicator::new("Operational").tone(Tone::Success),
        ))
        .child(example("Tones", tones))
        .child(example(
            "Animated",
            StatusIndicator::new("Live")
                .tone(Tone::Danger)
                .animated(true),
        ))
}
