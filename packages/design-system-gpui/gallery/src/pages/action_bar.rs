use cofob_design_system::{
    ActionBar, Button, ButtonVariant, Form, ScrollArea, Size, Stack, Text, TextField, TextTone,
};
use gpui::{App, Div, ParentElement as _, Styled as _, Window, div, rems};

use crate::example::{page, text, wide_example};

const SAVED: [(&str, &str, &str); 4] = [
    ("name", "Name", "Kitchen"),
    ("place", "Place", "Ground floor"),
    ("owner", "Owner", "Ada"),
    ("note", "Note", ""),
];

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let fields = SAVED.map(|(id, label, value)| (label, value, text(id, value, window, cx)));
    let changed = fields
        .iter()
        .any(|(_, saved, field)| *field.read(cx).value(cx) != **saved);
    let inputs = Stack::new().children(
        fields
            .iter()
            .map(|(label, _, field)| TextField::new(field).label(*label)),
    );
    let bar = ActionBar::new()
        .child(
            Text::new(if changed { "Not saved" } else { "No changes" })
                .size(Size::Sm)
                .tone(TextTone::Muted),
        )
        .action(
            Button::new("discard", "Discard")
                .variant(ButtonVariant::Secondary)
                .disabled(!changed)
                .on_click(move |_, window, cx| {
                    for (_, saved, field) in &fields {
                        field.update(cx, |field, cx| field.set_value(*saved, window, cx));
                    }
                }),
        )
        .action(Button::new("save", "Save").disabled(!changed));

    page(window, cx)
        .child(wide_example(
            "Basic",
            Form::new("room").on_submit(|_, _| {}).child(
                div()
                    .flex()
                    .flex_col()
                    .h(rems(16.))
                    .child(
                        div()
                            .flex_1()
                            .min_h_0()
                            .child(ScrollArea::new("fields").child(inputs)),
                    )
                    .child(bar),
            ),
        ))
        .child(wide_example(
            "Only buttons",
            ActionBar::new().action(Button::new("next", "Next step")),
        ))
}
