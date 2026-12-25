use cofob_design_system::{Checkbox, Fieldset, TextField};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{column, example, page, text};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let street = text("street", "", window, cx);
    let city = text("city", "", window, cx);
    let email = text("work-email", "", window, cx);
    let phone = text("phone", "", window, cx);
    let domain = text("domain", "", window, cx);

    let form = || column(0.);
    page(window, cx)
        .child(example(
            "Basic",
            form().child(
                Fieldset::new("address", "Address")
                    .description("We send the invoice to this address.")
                    .child(TextField::new(&street).label("Street"))
                    .child(TextField::new(&city).label("City")),
            ),
        ))
        .child(example(
            "With an error",
            form().child(
                Fieldset::new("contact", "Contact")
                    .error(Some("Enter an email address or a phone number."))
                    .child(TextField::new(&email).label("Work email"))
                    .child(TextField::new(&phone).label("Phone")),
            ),
        ))
        .child(example(
            "Disabled",
            form().child(
                Fieldset::new("custom-domain", "Custom domain")
                    .description("Your plan has no custom domain.")
                    .disabled(true)
                    .child(TextField::new(&domain).label("Domain"))
                    .child(Checkbox::new("redirect", "Redirect from www")),
            ),
        ))
}
