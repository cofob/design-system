use cofob_design_system::{Button, ButtonVariant, Field, Gap, Inline, TextField};
use gpui::{App, Div, Focusable as _, ParentElement as _, Window};

use crate::example::{column, example, page, text};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let date = text("release-date", "", window, cx);
    let time = text("start-time", "", window, cx);
    let guests = text("guests", "12", window, cx);
    let link = text("invite-link", "https://example.com/i/4f2a", window, cx);

    let form = || column(0.);
    page(window, cx)
        .child(example(
            "Basic",
            form().child(
                Field::new("Release date")
                    .focus_handle(&date.focus_handle(cx))
                    .child(TextField::new(&date).accessibility_label("Release date")),
            ),
        ))
        .child(example(
            "Hint and required",
            form().child(
                Field::new("Start time")
                    .focus_handle(&time.focus_handle(cx))
                    .hint("In your time zone.")
                    .required(true)
                    .child(TextField::new(&time).accessibility_label("Start time, required")),
            ),
        ))
        .child(example(
            "With an error",
            form().child(
                Field::new("Guests")
                    .focus_handle(&guests.focus_handle(cx))
                    .error(Some("Enter a number from 1 to 8."))
                    .child(TextField::new(&guests).accessibility_label("Guests")),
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
