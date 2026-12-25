use std::time::Duration;

use cofob_design_system::{
    Align, Button, ButtonVariant, ConfirmDialog, ConfirmOptions, Gap, Stack, Text, confirm_dialog,
};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let status = window.use_keyed_state("status", cx, |_, _| "Draft saved");
    let open = window.use_keyed_state("open", cx, |_, _| false);
    let archived = window.use_keyed_state("archived", cx, |_, _| false);
    let show = open.clone();

    page(window, cx)
        .child(example(
            "Basic",
            ConfirmDialog::new("publish", "Publish this post?")
                .trigger("Publish")
                .confirm_label("Publish"),
        ))
        .child(example(
            "Danger",
            ConfirmDialog::new("delete", "Delete this project?")
                .trigger("Delete project")
                .description("You cannot undo this action.")
                .danger(true)
                .confirm_label("Delete project")
                .cancel_label("Keep project"),
        ))
        .child(example(
            "Pending action",
            ConfirmDialog::new("restart", "Restart the server?")
                .trigger("Restart server")
                .confirm_label("Restart")
                .on_confirm_async(|_, cx| {
                    let timer = cx.background_executor().timer(Duration::from_millis(1500));
                    cx.spawn(async move |_| {
                        timer.await;
                        Ok(())
                    })
                }),
        ))
        .child(example(
            "With an error",
            ConfirmDialog::new("transfer", "Transfer this project?")
                .trigger("Transfer project")
                .confirm_label("Transfer")
                .on_confirm_async(|_, cx| {
                    cx.spawn(async move |_| Err("The new owner has no account.".into()))
                }),
        ))
        .child(example(
            "With details",
            ConfirmDialog::new("remove", "Remove Mira?")
                .trigger("Remove Mira")
                .danger(true)
                .confirm_label("Remove")
                .child(Text::new("Mira loses access to 3 projects.")),
        ))
        .child(example(
            "From code",
            Stack::new()
                .gap(Gap::Sm)
                .align(Align::Center)
                .child(Text::new(*status.read(cx)))
                .child(
                    Button::new("discard", "Discard draft")
                        .variant(ButtonVariant::Secondary)
                        .on_click(move |_, window, cx| {
                            let status = status.clone();
                            confirm_dialog(
                                ConfirmOptions::new("Discard the draft?")
                                    .danger(true)
                                    .confirm_label("Discard"),
                                window,
                                cx,
                                move |confirmed, _, cx| {
                                    if confirmed {
                                        status.write(cx, "Draft discarded");
                                    }
                                },
                            );
                        }),
                ),
        ))
        .child(example(
            "Controlled",
            Stack::new()
                .gap(Gap::Sm)
                .align(Align::Center)
                .child(Text::new(if *archived.read(cx) {
                    "Archived"
                } else {
                    "Active"
                }))
                .child(
                    Button::new("archive", "Archive")
                        .variant(ButtonVariant::Secondary)
                        .on_click(move |_, _, cx| show.write(cx, true)),
                )
                .child(
                    ConfirmDialog::new("archive-note", "Archive this note?")
                        .open(*open.read(cx))
                        .on_open_change(move |value, _, cx| open.write(cx, value))
                        .confirm_label("Archive")
                        .on_confirm(move |_, cx| archived.write(cx, true)),
                ),
        ))
        .child(example(
            "Trigger label",
            ConfirmDialog::new("clear", "Clear 3 alerts?")
                .trigger(
                    Button::new("show-clear", "3")
                        .variant(ButtonVariant::Secondary)
                        .accessibility_label("Clear 3 alerts"),
                )
                .confirm_label("Clear"),
        ))
}
