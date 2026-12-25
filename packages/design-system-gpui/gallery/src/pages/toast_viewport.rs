use std::time::Duration;

use cofob_design_system::{
    Button, ButtonVariant, Inline, Toast, ToastPosition, ToastProvider, ToastViewport, Tone,
};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let uploads = window.use_keyed_state("uploads", cx, |_, _| ToastProvider::new());
    let connection = window.use_keyed_state("connection", cx, |_, _| ToastProvider::new());

    page(window, cx)
        .child(example(
            "Basic",
            Inline::new()
                .child(ToastViewport::new(&uploads).position(ToastPosition::TopRight))
                .child(Button::new("upload", "Upload").on_click(move |_, _, cx| {
                    let toast = Toast::new("Upload finished").tone(Tone::Success);
                    uploads.update(cx, |toasts, cx| toasts.show(toast, cx));
                })),
        ))
        .child(example(
            "Labels",
            Inline::new()
                .child(
                    ToastViewport::new(&connection)
                        .position(ToastPosition::TopRight)
                        .label("Connection messages")
                        .close_label("Close message"),
                )
                .child(
                    Button::new("check", "Check connection")
                        .variant(ButtonVariant::Secondary)
                        .on_click(move |_, _, cx| {
                            let toast = Toast::new("Connection lost")
                                .tone(Tone::Danger)
                                .duration(Duration::ZERO);
                            connection.update(cx, |toasts, cx| toasts.show(toast, cx));
                        }),
                ),
        ))
}
