use cofob_design_system::{Choice, Gap, Radio, RadioGroup, Stack, Text, TextField};
use gpui::{App, Div, ParentElement as _, SharedString, Window};

use crate::example::{column, example, page, text};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let interval = window.use_keyed_state("interval", cx, |_, _| SharedString::from("daily"));
    let current = interval.read(cx).clone();
    let deadline = window.use_keyed_state("deadline", cx, |_, _| false);
    let on_a_date = *deadline.read(cx);
    let no_deadline = deadline.clone();
    let date = text("deadline-date", "", window, cx);
    let form = || column(0.);

    page(window, cx)
        .child(example(
            "Basic",
            form().child(
                RadioGroup::new("plan", "Plan")
                    .options([("starter", "Starter"), ("pro", "Pro")])
                    .default_value("pro"),
            ),
        ))
        .child(example(
            "Descriptions",
            form().child(
                RadioGroup::new("visibility", "Visibility")
                    .description("You can change this later.")
                    .options([
                        Choice::new("public", "Public").description("Anyone can read it."),
                        Choice::new("team", "Team").description("Only members can read it."),
                        Choice::new("private", "Private").disabled(true),
                    ])
                    .default_value("team"),
            ),
        ))
        .child(example(
            "Horizontal",
            form().child(
                RadioGroup::new("units", "Units")
                    .horizontal()
                    .options([("metric", "Metric"), ("imperial", "Imperial")])
                    .default_value("metric"),
            ),
        ))
        .child(example(
            "With an error",
            form().child(
                RadioGroup::new("contact", "Contact method")
                    .options([("email", "Email"), ("phone", "Phone")])
                    .error(Some("Choose a contact method.")),
            ),
        ))
        .child(example(
            "Disabled",
            form().child(
                RadioGroup::new("channel", "Release channel")
                    .options([("stable", "Stable"), ("beta", "Beta")])
                    .default_value("stable")
                    .disabled(true),
            ),
        ))
        .child(example(
            "Controlled",
            form().child(
                Stack::new()
                    .gap(Gap::Sm)
                    .child(
                        RadioGroup::new("summary", "Summary")
                            .options([("hourly", "Hourly"), ("daily", "Daily")])
                            .value(current.clone())
                            .on_value_change(move |value, _, cx| interval.write(cx, value.clone())),
                    )
                    .child(Text::new(format!("Interval: {current}"))),
            ),
        ))
        .child(example(
            "Custom options",
            form().child(
                RadioGroup::new("deadline-group", "Deadline")
                    .child(
                        Radio::new("no-deadline", "None")
                            .checked(!on_a_date)
                            .on_checked_change(move |_, _, cx| no_deadline.write(cx, false)),
                    )
                    .child(
                        Radio::new("on-a-date", "On a date")
                            .checked(on_a_date)
                            .on_checked_change(move |_, _, cx| deadline.write(cx, true)),
                    )
                    .child(
                        TextField::new(&date)
                            .accessibility_label("Deadline date")
                            .placeholder("2026-12-31"),
                    ),
            ),
        ))
}
