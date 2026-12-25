use std::rc::Rc;

use cofob_design_system::{Gap, Poll, PollLabels, PollOption, Stack, Text};
use gpui::{App, Div, ParentElement as _, SharedString, Window};

use crate::example::{example, page, wide_example};

fn translated(window: &mut Window, cx: &mut App) -> Stack {
    let value = window.use_keyed_state("value", cx, |_, _| Vec::<SharedString>::new());
    let current = value.read(cx).clone();
    let shown = if current.is_empty() {
        "none".to_string()
    } else {
        current.join(", ")
    };
    Stack::new()
        .gap(Gap::Sm)
        .child(
            Poll::new(
                "drink",
                "Tee oder Kaffee?",
                [
                    PollOption::new("tee", "Tee", 2),
                    PollOption::new("kaffee", "Kaffee", 5),
                ],
            )
            .value(current)
            .on_value_change(move |next, _, cx| {
                value.update(cx, |value, cx| {
                    *value = next.to_vec();
                    cx.notify();
                });
            })
            .labels(PollLabels {
                vote: "Abstimmen".into(),
                change: "Stimme ändern".into(),
                closed: "Beendet".into(),
                votes: Rc::new(|count| format!("Stimmen: {count}").into()),
            }),
        )
        .child(Text::new(format!("Vote: {shown}")))
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    page(window, cx)
        .child(example(
            "Basic",
            Poll::new(
                "day",
                "When do we meet?",
                [
                    PollOption::new("saturday", "Saturday", 4),
                    PollOption::new("sunday", "Sunday", 2),
                ],
            ),
        ))
        .child(example(
            "Several answers",
            Poll::new(
                "food",
                "What do you bring?",
                [
                    PollOption::new("bread", "Bread", 1),
                    PollOption::new("fruit", "Fruit", 3),
                    PollOption::new("tea", "Tea", 0),
                ],
            )
            .multiple(true)
            .default_value(["bread", "fruit"]),
        ))
        .child(example(
            "Closed",
            Poll::new(
                "color",
                "Which color for the door?",
                [
                    PollOption::new("green", "Green", 9),
                    PollOption::new("blue", "Blue", 3),
                ],
            )
            .closed(true),
        ))
        .child(wide_example(
            "Controlled and translated",
            translated(window, cx),
        ))
}
