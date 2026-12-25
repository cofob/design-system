use cofob_design_system::{
    Accordion, AccordionItem, Container, ContainerSize, Kbd, Link, Stack, Text,
};
use gpui::{App, Div, ParentElement as _, SharedString, Window};

use crate::example::{page, wide_example};

fn item(id: &'static str, heading: &'static str, content: &'static str) -> AccordionItem {
    AccordionItem::new(id, heading).child(content)
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let open = window.use_keyed_state("open", cx, |_, _| vec![SharedString::from("shipping")]);
    let value = open.read(cx).clone();
    let text = if value.is_empty() {
        "none".to_string()
    } else {
        value.join(", ")
    };

    page(window, cx)
        .child(wide_example(
            "Basic",
            Accordion::new(
                "questions",
                [
                    item("cost", "Is there a free plan?", "Yes. It includes one project."),
                    item("export", "Can I export my notes?", "Yes, as Markdown or HTML."),
                ],
            ),
        ))
        .child(wide_example(
            "Multiple open items",
            Accordion::new(
                "changes",
                [
                    item("added", "Added", "Search in archived notes."),
                    item("fixed", "Fixed", "Focus order in the editor."),
                    item("removed", "Removed", "The old import page."),
                ],
            )
            .multiple(true)
            .default_value(["added", "fixed"]),
        ))
        .child(wide_example(
            "Controlled",
            Container::new().size(ContainerSize::Narrow).child(
                Stack::new()
                    .child(
                        Accordion::new(
                            "delivery",
                            [
                                item("shipping", "Shipping", "Two to four days."),
                                item("returns", "Returns", "Free for 30 days."),
                            ],
                        )
                        .value(value)
                        .on_value_change(move |value, _, cx| open.write(cx, value.to_vec())),
                    )
                    .child(Text::new(format!("Open: {text}"))),
            ),
        ))
        .child(wide_example(
            "Rich content",
            Accordion::new(
                "help",
                [
                    AccordionItem::new("search", "Search").child(
                        Text::new("Press ")
                            .child(Kbd::new("/"))
                            .child(" to search."),
                    ),
                    AccordionItem::new("contact", "Contact")
                        .child(Link::new("message", "Send a message")),
                ],
            )
            .default_value(["search"]),
        ))
}
