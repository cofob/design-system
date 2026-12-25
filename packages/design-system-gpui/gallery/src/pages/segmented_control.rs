use cofob_design_system::{
    Button, Choice, Form, Gap, SegmentedControl, Size, Stack, Text, TextField,
};
use gpui::{App, Div, ParentElement as _, SharedString, Window};

use crate::example::{column, example, page, text};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let alignment = window.use_keyed_state("alignment", cx, |_, _| SharedString::from("left"));
    let aligned = alignment.read(cx).clone();
    let filter = window.use_keyed_state("filter", cx, |_, _| SharedString::from("all"));
    let status = filter.read(cx).clone();
    let team = text("team", "", window, cx);
    let form = || column(0.);
    let period = |id: &'static str, label: &'static str| {
        SegmentedControl::new(id, label)
            .options([("day", "Day"), ("week", "Week")])
            .default_value("day")
    };
    let tasks = [("Update the menu", "open"), ("Order chairs", "done")]
        .into_iter()
        .filter(|(_, task)| status == "all" || status == *task)
        .map(|(title, _)| Text::new(title).id(title));

    page(window, cx)
        .child(example(
            "Basic",
            form().child(
                SegmentedControl::new("view", "View")
                    .options([("list", "List"), ("board", "Board"), ("calendar", "Calendar")])
                    .default_value("list"),
            ),
        ))
        .child(example(
            "Sizes",
            form().child(
                Stack::new()
                    .child(period("small", "Small").size(Size::Sm))
                    .child(period("medium", "Medium").size(Size::Md))
                    .child(period("large", "Large").size(Size::Lg)),
            ),
        ))
        .child(example(
            "Disabled",
            form().child(
                Stack::new()
                    .child(
                        SegmentedControl::new("plan", "Plan")
                            .options([("free", "Free"), ("team", "Team")])
                            .default_value("team")
                            .disabled(true),
                    )
                    .child(
                        SegmentedControl::new("region", "Region")
                            .options([
                                Choice::new("eu", "Europe"),
                                Choice::new("us", "America"),
                                Choice::new("ap", "Asia").disabled(true),
                            ])
                            .default_value("eu"),
                    ),
            ),
        ))
        .child(example(
            "Controlled",
            form().child(
                Stack::new()
                    .gap(Gap::Sm)
                    .child(
                        SegmentedControl::new("align", "Alignment")
                            .options([("left", "Left"), ("center", "Center"), ("right", "Right")])
                            .value(aligned.clone())
                            .on_value_change(move |value, _, cx| {
                                alignment.write(cx, value.clone());
                            }),
                    )
                    .child(Text::new(format!("Alignment: {aligned}"))),
            ),
        ))
        .child(example(
            "Filter with a hidden label",
            form().child(
                Stack::new()
                    .child(
                        SegmentedControl::new("status", "Task status")
                            .label_hidden(true)
                            .options([("all", "All"), ("open", "Open"), ("done", "Done")])
                            .value(status.clone())
                            .on_value_change(move |value, _, cx| filter.write(cx, value.clone())),
                    )
                    .child(Stack::new().gap(Gap::Xs).children(tasks)),
            ),
        ))
        .child(example(
            "In a form",
            form().child(
                Form::new("team-form")
                    .child(TextField::new(&team).label("Team name"))
                    .child(
                        SegmentedControl::new("billing", "Billing")
                            .options([("month", "Monthly"), ("year", "Yearly")])
                            .default_value("year")
                            .full_width(true),
                    )
                    .child(Button::new("continue", "Continue")),
            ),
        ))
}
