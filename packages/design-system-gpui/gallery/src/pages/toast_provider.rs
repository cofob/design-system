use std::time::Duration;

use cofob_design_system::{
    Align, Button, ButtonVariant, Gap, Inline, Stack, Text, Toast, ToastPosition, ToastProvider,
    ToastViewport, Tone,
};
use gpui::{App, Div, Entity, ParentElement as _, Task, Window};

use crate::example::{example, page};

fn secondary(id: &'static str, label: &'static str) -> Button {
    Button::new(id, label).variant(ButtonVariant::Secondary)
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let toasts = window.use_keyed_state("toasts", cx, |_, _| ToastProvider::new());
    let limited = window.use_keyed_state("limited", cx, |_, _| {
        ToastProvider::new()
            .default_duration(Duration::from_secs(2))
            .limit(2)
    });
    let left = window.use_keyed_state("left", cx, |_, _| ToastProvider::new());

    page(window, cx)
        .child(example(
            "Basic",
            Button::new("save", "Save changes").on_click({
                let toasts = toasts.clone();
                move |_, _, cx| {
                    let toast = Toast::new("Changes saved").description("The new version is live.");
                    toasts.update(cx, |toasts, cx| toasts.show(toast, cx));
                }
            }),
        ))
        .child(example(
            "Tones",
            Inline::new().gap(Gap::Sm).children(
                [
                    ("Success", "Backup finished", Tone::Success),
                    ("Warning", "Storage is almost full", Tone::Warning),
                    ("Danger", "Backup failed", Tone::Danger),
                ]
                .map(|(label, title, tone)| {
                    let toasts = toasts.clone();
                    secondary(label, label).on_click(move |_, _, cx| {
                        let toast = Toast::new(title).tone(tone);
                        toasts.update(cx, |toasts, cx| toasts.show(toast, cx));
                    })
                }),
            ),
        ))
        .child(example("With an action", archive(&toasts, window, cx)))
        .child(example(
            "Running task",
            Inline::new()
                .gap(Gap::Sm)
                .child(Button::new("publish", "Publish site").on_click({
                    let toasts = toasts.clone();
                    move |_, _, cx| run(&toasts, "Publishing the site", Ok("12 pages published"), cx)
                }))
                .child(secondary("import", "Import notes").on_click({
                    let toasts = toasts.clone();
                    move |_, _, cx| run(&toasts, "Importing notes", Err("The file is empty."), cx)
                })),
        ))
        .child(example(
            "Update a toast",
            Button::new("upload", "Upload photos").on_click({
                let toasts = toasts.clone();
                move |_, _, cx| upload(toasts.clone(), cx)
            }),
        ))
        .child(ToastViewport::new(&toasts))
        .child(example(
            "Duration and limit",
            Inline::new()
                .gap(Gap::Sm)
                .child(Button::new("copy", "Copy link").on_click({
                    let toasts = limited.clone();
                    move |_, _, cx| {
                        toasts.update(cx, |toasts, cx| toasts.show("Link copied", cx));
                    }
                }))
                .child(secondary("offline", "Go offline").on_click({
                    let toasts = limited.clone();
                    move |_, _, cx| {
                        // This toast stays until the person closes it.
                        let toast = Toast::new("Offline").duration(Duration::ZERO);
                        toasts.update(cx, |toasts, cx| toasts.show(toast, cx));
                    }
                }))
                .child(ToastViewport::new(&limited).label("Messages")),
        ))
        .child(example(
            "Position",
            Inline::new()
                .child(Button::new("page", "Publish").on_click({
                    let toasts = left.clone();
                    move |_, _, cx| {
                        toasts.update(cx, |toasts, cx| toasts.show("Page published", cx));
                    }
                }))
                .child(ToastViewport::new(&left).position(ToastPosition::TopLeft)),
        ))
}

fn archive(toasts: &Entity<ToastProvider>, window: &mut Window, cx: &mut App) -> Stack {
    let archived = window.use_keyed_state("archived", cx, |_, _| false);
    let text = if *archived.read(cx) {
        "Archived"
    } else {
        "Active"
    };
    let toasts = toasts.clone();
    Stack::new()
        .gap(Gap::Sm)
        .align(Align::Center)
        .child(Text::new(text))
        .child(
            Button::new("archive", "Archive note").on_click(move |_, _, cx| {
                archived.write(cx, true);
                let archived = archived.clone();
                let toast = Toast::new("Note archived")
                    .action("Undo", move |_, cx| archived.write(cx, false));
                toasts.update(cx, |toasts, cx| toasts.show(toast, cx));
            }),
        )
}

fn run(
    toasts: &Entity<ToastProvider>,
    pending: &'static str,
    result: Result<&'static str, &'static str>,
    cx: &mut App,
) {
    let timer = cx
        .background_executor()
        .timer(Duration::from_millis(1500));
    let task: Task<_> = cx.spawn(async move |_| {
        timer.await;
        result
    });
    toasts.update(cx, |toasts, cx| {
        let result = |result: &Result<&'static str, &'static str>| match *result {
            Ok(title) => Toast::new(title).tone(Tone::Success),
            Err(error) => Toast::new("Import failed")
                .description(error)
                .tone(Tone::Danger),
        };
        toasts.follow(task, pending, result, cx).detach();
    });
}

fn upload(toasts: Entity<ToastProvider>, cx: &mut App) {
    let toast = Toast::new("Uploading photos")
        .description("0 of 3")
        .pending(true);
    let id = toasts.update(cx, |toasts, cx| toasts.show(toast, cx));
    cx.spawn(async move |cx| {
        for count in 1..=3 {
            cx.background_executor()
                .timer(Duration::from_millis(600))
                .await;
            let change = |toast: Toast| toast.description(format!("{count} of 3"));
            toasts.update(cx, |toasts, cx| toasts.update(id, change, cx));
        }
        let done = |_| Toast::new("Photos uploaded").tone(Tone::Success);
        toasts.update(cx, |toasts, cx| toasts.update(id, done, cx));
    })
    .detach();
}
