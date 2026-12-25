use cofob_design_system::{Button, Gap, Icon, Size, Stack, Text, TextField, TextFieldState};
use gpui::{App, Div, ParentElement as _, Window};

use crate::{
    example::{column, example, page, text},
    icons,
};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let name = text("name", "", window, cx);
    let email = text("email", "", window, cx);
    let website = text("website", "example", window, cx);
    let small = text("small", "", window, cx);
    let medium = text("medium", "", window, cx);
    let large = text("large", "", window, cx);
    let price = text("price", "", window, cx);
    let address = text("address", "field-notes", window, cx);
    let code = text("code", "", window, cx);
    let code_error = window.use_keyed_state("code-error", cx, |_, _| false);
    let title = window.use_keyed_state("title", cx, |window, cx| {
        TextFieldState::new(window, cx).max_length(60, cx)
    });
    let plan = text("disabled", "Read only", window, cx);

    let form = || column(0.);
    let sizes = Stack::new()
        .child(TextField::new(&small).label("Small").size(Size::Sm))
        .child(TextField::new(&medium).label("Medium").size(Size::Md))
        .child(TextField::new(&large).label("Large").size(Size::Lg));
    let controlled = Stack::new()
        .gap(Gap::Sm)
        .child(TextField::new(&address).label("Address"))
        .child(Text::new(format!(
            "example.com/{}",
            address.read(cx).value(cx)
        )));
    let error = code_error.read(cx).then_some("Enter the code from the email.");
    let validation = Stack::new()
        .child(TextField::new(&code).label("Code").error(error))
        .child(
            Button::new("confirm", "Confirm")
                .full_width(true)
                .on_click(move |_, _, cx| {
                    let empty = code.read(cx).value(cx).is_empty();
                    code_error.write(cx, empty);
                }),
        );

    page(window, cx)
        .child(example(
            "Basic",
            form().child(TextField::new(&name).label("Name")),
        ))
        .child(example(
            "Hint and required",
            form().child(
                TextField::new(&email)
                    .label("Email")
                    .hint("We only use this for replies.")
                    .required(true),
            ),
        ))
        .child(example(
            "With an error",
            form().child(
                TextField::new(&website)
                    .label("Website")
                    .error(Some("Enter a full URL.")),
            ),
        ))
        .child(example("Sizes", form().child(sizes)))
        .child(example(
            "Icon and unit",
            form().child(
                TextField::new(&price)
                    .label("Price")
                    .leading(Icon::new(icons::WALLET))
                    .trailing("EUR"),
            ),
        ))
        .child(example("Controlled", form().child(controlled)))
        .child(example("Validation on submit", form().child(validation)))
        .child(example(
            "Character counter",
            form().child(
                TextField::new(&title)
                    .label("Title")
                    .hint("Shown in search results.")
                    .show_count(true),
            ),
        ))
        .child(example(
            "Disabled",
            form().child(TextField::new(&plan).label("Disabled").disabled(true)),
        ))
}
