use cofob_design_system::{
    Alert, AlertVariant, Button, ButtonVariant, Form, Gap, Icon, Link, Size, Stack, TextField, Tone,
};
use gpui::{App, Div, Focusable as _, IntoElement as _, ParentElement as _, Window};

use crate::{
    example::{column, example, page, text, wide_example},
    icons,
};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let tones = Stack::new()
        .gap(Gap::Sm)
        .child(
            Alert::new("neutral")
                .tone(Tone::Neutral)
                .text("The archive has 12 notes."),
        )
        .child(Alert::new("info").text("A new version is available."))
        .child(
            Alert::new("success")
                .tone(Tone::Success)
                .text("Changes saved."),
        )
        .child(
            Alert::new("warning")
                .tone(Tone::Warning)
                .text("The certificate expires in 7 days."),
        )
        .child(
            Alert::new("danger")
                .tone(Tone::Danger)
                .text("The upload failed."),
        );

    let alert = window.use_keyed_state("alert-open", cx, |_, _| true);
    let dismissible = if *alert.read(cx) {
        Alert::new("saved")
            .tone(Tone::Success)
            .title("Changes saved")
            .text("The new version is live.")
            .dismiss_label("Dismiss saved message")
            .on_dismiss(move |_, cx| alert.write(cx, false))
            .into_any_element()
    } else {
        Button::new("show-alert", "Show alert")
            .on_click(move |_, _, cx| alert.write(cx, true))
            .into_any_element()
    };

    let banner = window.use_keyed_state("banner-open", cx, |_, _| true);
    let banner = if *banner.read(cx) {
        Alert::new("banner")
            .variant(AlertVariant::Banner)
            .tone(Tone::Warning)
            .text("The editor is read-only on Sunday from 02:00 to 04:00.")
            .dismiss_label("Dismiss banner")
            .on_dismiss(move |_, cx| banner.write(cx, false))
            .into_any_element()
    } else {
        Button::new("show-banner", "Show banner")
            .on_click(move |_, _, cx| banner.write(cx, true))
            .into_any_element()
    };

    let domain = text("domain", "", window, cx);
    let invalid = window.use_keyed_state("invalid", cx, |_, _| false);
    let message = invalid.read(cx).then(|| {
        let domain = domain.clone();
        Alert::new("invalid-domain")
            .tone(Tone::Danger)
            .title("The domain was not added")
            .text(
                Link::new("enter", "Enter a domain")
                    .on_click(move |_, window, cx| domain.focus_handle(cx).focus(window, cx)),
            )
    });
    let form = Stack::new()
        .children(message)
        .child(TextField::new(&domain).label("Domain"))
        .child(Button::new("add", "Add domain"));
    let form = Form::new("domain-form")
        .on_submit(move |_, cx| {
            let empty = domain.read(cx).value(cx).is_empty();
            invalid.write(cx, empty);
        })
        .child(form);

    page(window, cx)
        .child(wide_example(
            "Basic",
            Alert::new("basic")
                .title("Maintenance on Sunday")
                .text("The editor is read-only from 02:00 to 04:00."),
        ))
        .child(wide_example("Tones", tones))
        .child(wide_example(
            "Icon",
            Alert::new("storage")
                .tone(Tone::Warning)
                .icon(Icon::new(icons::TRIANGLE_ALERT))
                .title("Storage is almost full")
                .text("9.6 GB of 10 GB used."),
        ))
        .child(wide_example("Dismissible", dismissible))
        .child(wide_example("Page banner", banner))
        .child(wide_example(
            "With an action",
            Alert::new("build")
                .tone(Tone::Danger)
                .title("Build failed")
                .text("2 of 214 tests failed.")
                .child(
                    Button::new("again", "Run again")
                        .size(Size::Sm)
                        .variant(ButtonVariant::Secondary),
                ),
        ))
        .child(example("In a form", column(0.).child(form)))
}
