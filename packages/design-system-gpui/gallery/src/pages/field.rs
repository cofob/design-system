use cofob_design_system::{Button, ButtonVariant, DateField, Field, Gap, Inline, NumberField, TextField, TimeField};
use gpui::{App, Div, Focusable as _, ParentElement as _, Window};

use crate::example::{column, example, page, text};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let [date, time, guests] = ["date-focus", "time-focus", "guests-focus"].map(|id| {
        window
            .use_keyed_state(id, cx, |_, cx| cx.focus_handle())
            .read(cx)
            .clone()
    });
    let link = text("invite-link", "https://example.com/i/4f2a", window, cx);

    let form = || column(0.);
    page(window, cx)
        .child(example(
            "Basic",
            form().child(
                Field::new("Release date")
                    .focus_handle(&date)
                    .child(DateField::new("release-date").accessibility_label("Release date").focus_handle(&date)),
            ),
        ))
        .child(example(
            "Hint and required",
            form().child(
                Field::new("Start time")
                    .focus_handle(&time)
                    .hint("In your time zone.")
                    .required(true)
                    .child(TimeField::new("start-time").accessibility_label("Start time").required(true).focus_handle(&time)),
            ),
        ))
        .child(example(
            "With an error",
            form().child(
                Field::new("Guests")
                    .focus_handle(&guests)
                    .error(Some("Enter a number from 1 to 8."))
                    .child(NumberField::new("guests").accessibility_label("Guests").min(1.).max(8.).default_value(12.).show_step_buttons(false).focus_handle(&guests)),
            ),
        ))
        .child(example(
            "With a button",
            form().child(
                Field::new("Invite link")
                    .focus_handle(&link.focus_handle(cx))
                    .child(
                        Inline::new()
                            .gap(Gap::Sm)
                            .wrap(false)
                            .child(
                                TextField::new(&link)
                                    .accessibility_label("Invite link")
                                    .read_only(true),
                            )
                            .child(
                                Button::new("select", "Select")
                                    .variant(ButtonVariant::Secondary)
                                    .on_click(move |_, window, cx| {
                                        link.update(cx, |link, cx| {
                                            link.focus(window, cx);
                                            link.select_all(window, cx);
                                        });
                                    }),
                            ),
                    ),
            ),
        ))
}
