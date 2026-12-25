use cofob_design_system::{
    Align, Button, ButtonVariant, Checkbox, Drawer, Gap, Inline, Side, Stack, Text, close_dialog,
};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let open = window.use_keyed_state("open", cx, |_, _| false);
    let views = window.use_keyed_state("views", cx, |_, _| 0);
    let cart = Drawer::new("cart", "Cart")
        .open(*open.read(cx))
        .trigger("Open cart")
        .footer(Button::new("continue", "Continue shopping").on_click(close_dialog))
        .child(Text::new("The cart is empty."))
        .on_open_change({
            let views = views.clone();
            move |value, _, cx| {
                open.write(cx, value);
                if value {
                    views.update(cx, |views, _| *views += 1);
                }
            }
        });

    page(window, cx)
        .child(example(
            "Basic",
            Drawer::new("history", "History")
                .trigger("Show history")
                .child(Text::new("Mira changed the title at 09:41.")),
        ))
        .child(example(
            "With a footer",
            Drawer::new("filters", "Filters")
                .trigger("Open filters")
                .description("Choose which notes to show.")
                .footer(Button::new("show", "Show results").on_click(close_dialog))
                .child(
                    Stack::new()
                        .child(Checkbox::new("drafts", "Drafts"))
                        .child(Checkbox::new("archived", "Archived notes")),
                ),
        ))
        .child(example(
            "Sides",
            Inline::new()
                .gap(Gap::Sm)
                .child(
                    Drawer::new("left", "Left drawer")
                        .side(Side::Left)
                        .trigger("Left")
                        .child(Text::new("Opens from the left.")),
                )
                .child(
                    Drawer::new("top", "Top drawer")
                        .side(Side::Top)
                        .trigger("Top")
                        .child(Text::new("Opens from the top.")),
                )
                .child(
                    Drawer::new("bottom", "Bottom drawer")
                        .side(Side::Bottom)
                        .trigger("Bottom")
                        .child(Text::new("Opens from the bottom.")),
                ),
        ))
        .child(example(
            "Controlled",
            Stack::new()
                .gap(Gap::Sm)
                .align(Align::Center)
                .child(Text::new(format!("Opened: {}", views.read(cx))))
                .child(cart),
        ))
        .child(example(
            "Button labels",
            Drawer::new("messages", "Messages")
                .trigger(
                    Button::new("show-messages", "5")
                        .variant(ButtonVariant::Secondary)
                        .accessibility_label("Open 5 messages"),
                )
                .close_label("Close messages")
                .child(Text::new("Five messages are new.")),
        ))
}
