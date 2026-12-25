use cofob_design_system::{Button, Form, Gap, PasswordInput, Size, Stack, Text, TextField};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{column, example, page, text};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let password = text("password", "", window, cx);
    let new_password = text("new-password", "", window, cx);
    let old_password = text("old-password", "", window, cx);
    let api_key = text("api-key", "cf-example-key", window, cx);
    let small = text("small", "", window, cx);
    let medium = text("medium", "", window, cx);
    let large = text("large", "", window, cx);
    let passphrase = text("passphrase", "", window, cx);
    let email = text("email", "", window, cx);
    let account_password = text("account-password", "", window, cx);
    let long_enough = passphrase.read(cx).value(cx).chars().count() >= 12;

    let form = || column(0.);
    page(window, cx)
        .child(example(
            "Basic",
            form().child(PasswordInput::new(&password).label("Password")),
        ))
        .child(example(
            "New password",
            form().child(
                PasswordInput::new(&new_password)
                    .label("New password")
                    .hint("At least 12 characters.")
                    .required(true),
            ),
        ))
        .child(example(
            "With an error",
            form().child(
                PasswordInput::new(&old_password)
                    .label("Current password")
                    .error(Some("The password is not correct.")),
            ),
        ))
        .child(example(
            "Button label",
            form().child(
                PasswordInput::new(&api_key)
                    .label("API key")
                    .toggle_label("Show API key"),
            ),
        ))
        .child(example(
            "Sizes",
            form().child(
                Stack::new()
                    .child(PasswordInput::new(&small).label("Small").size(Size::Sm))
                    .child(PasswordInput::new(&medium).label("Medium"))
                    .child(PasswordInput::new(&large).label("Large").size(Size::Lg)),
            ),
        ))
        .child(example(
            "Controlled",
            form().child(
                Stack::new()
                    .gap(Gap::Sm)
                    .child(PasswordInput::new(&passphrase).label("Passphrase"))
                    .child(Text::new(if long_enough {
                        "Long enough"
                    } else {
                        "Too short"
                    })),
            ),
        ))
        .child(example(
            "Sign-in form",
            form().child(
                Form::new("sign-in")
                    .on_submit(|_, _| {})
                    .child(TextField::new(&email).label("Email").required(true))
                    .child(
                        PasswordInput::new(&account_password)
                            .label("Password")
                            .required(true),
                    )
                    .child(Button::new("sign-in-button", "Sign in")),
            ),
        ))
}
