use std::time::Duration;

use cofob_design_system::{
    Attachment, AttachmentList, Button, ButtonVariant, Gap, Icon, IconButton, Inline,
    MessageComposer, MessageFile, MessageQuote, MessageSuggestion, MessageSuggestions, Size, Stack,
    Tag, Text, TextareaState,
};
use gpui::{App, Div, Entity, ParentElement as _, SharedString, Window};

use crate::{
    example::{page, wide_example},
    icons::{AT_SIGN, PAPERCLIP, SMILE},
};

pub fn draft(
    id: &'static str,
    value: &'static str,
    window: &mut Window,
    cx: &mut App,
) -> Entity<TextareaState> {
    window.use_keyed_state(id, cx, |window, cx| {
        TextareaState::new(window, cx).default_value(value, window, cx)
    })
}

fn icon_button(id: &'static str, label: &'static str, icon: &'static str) -> IconButton {
    IconButton::new(id, label)
        .icon(Icon::new(icon))
        .variant(ButtonVariant::Ghost)
}

fn basic(window: &mut Window, cx: &mut App) -> Stack {
    let text = draft("basic", "", window, cx);
    let sent = window.use_keyed_state("sent", cx, |_, _| SharedString::from("nothing"));
    let label = format!("Sent: {}", sent.read(cx));
    Stack::new()
        .gap(Gap::Sm)
        .child(MessageComposer::new(&text).on_send(move |text, _, cx| {
            sent.update(cx, |sent, cx| {
                *sent = text;
                cx.notify();
            });
        }))
        .child(Text::new(label))
}

/// The first attempt fails.
fn pending(window: &mut Window, cx: &mut App) -> MessageComposer {
    let text = draft("reply", "I will be late.", window, cx);
    let state = window.use_keyed_state("attempts", cx, |_, _| (0, ""));
    MessageComposer::new(&text)
        .label("Reply")
        .error(state.read(cx).1)
        .on_send_async(move |_, _, cx| {
            state.update(cx, |state, cx| {
                state.1 = "";
                cx.notify();
            });
            let state = state.clone();
            cx.spawn(async move |cx| {
                cx.background_executor().timer(Duration::from_secs(1)).await;
                state.update(cx, |state, cx| {
                    state.0 += 1;
                    if state.0 == 1 {
                        state.1 = "The message was not sent. Send it again.";
                    }
                    cx.notify();
                    state.0 > 1
                })
            })
        })
}

fn controlled(window: &mut Window, cx: &mut App) -> Stack {
    let text = window.use_keyed_state("answer", cx, |window, cx| {
        TextareaState::new(window, cx)
            .max_length(200, cx)
            .default_value("Thank you!", window, cx)
    });
    let count = text.read(cx).value(cx).chars().count();
    Stack::new()
        .gap(Gap::Sm)
        .child(
            MessageComposer::new(&text)
                .label("Answer")
                .on_send(|_, _, _| {}),
        )
        .child(
            Inline::new()
                .gap(Gap::Sm)
                .child(
                    Button::new("template", "Use a template")
                        .variant(ButtonVariant::Secondary)
                        .size(Size::Sm)
                        .on_click(move |_, window, cx| {
                            text.update(cx, |text, cx| {
                                text.set_value("I will check it.", window, cx);
                            });
                        }),
                )
                .child(Text::new(format!("{count} of 200"))),
        )
}

fn people(query: &str) -> Vec<MessageSuggestion> {
    [
        ("ada", "Ada Green", "Design", "@Ada"),
        ("bo", "Bo Lind", "Support", "@Bo"),
        ("mira", "Mira Rao", "Development", "@Mira"),
    ]
    .into_iter()
    .filter(|(_, name, _, _)| name.to_lowercase().starts_with(&query.to_lowercase()))
    .map(|(id, name, team, text)| {
        MessageSuggestion::new(id, name)
            .description(team)
            .text(text)
    })
    .collect()
}

fn suggestions(window: &mut Window, cx: &mut App) -> MessageComposer {
    let text = draft("suggestions", "", window, cx);
    MessageComposer::new(&text)
        .placeholder("Write @ to name a person")
        .suggestions(MessageSuggestions::new("@", "People", people))
        .results_label(|count| format!("People: {count}").into())
        .action(
            icon_button("name", "Name a person", AT_SIGN).on_click(move |_, window, cx| {
                text.update(cx, |text, cx| text.insert("@", window, cx));
            }),
        )
}

fn attachments(window: &mut Window, cx: &mut App) -> Stack {
    let text = draft("photos", "", window, cx);
    let photos = window.use_keyed_state("photo-count", cx, |_, _| 0);
    let count = *photos.read(cx);
    let set = |next: usize| {
        let photos = photos.clone();
        move |cx: &mut App| {
            photos.update(cx, |photos, cx| {
                *photos = next;
                cx.notify();
            });
        }
    };
    let (attach, clear) = (set(count + 1), set(0));
    Stack::new()
        .gap(Gap::Sm)
        .child(
            Inline::new().gap(Gap::Sm).children(
                (1..=count).map(|index| Tag::new(("photo", index), format!("photo-{index}.jpg"))),
            ),
        )
        .child(
            MessageComposer::new(&text)
                .label("Message with files")
                .allow_empty(count > 0)
                .on_send(move |_, _, cx| clear(cx))
                .action(
                    icon_button("attach", "Attach a photo", PAPERCLIP).on_click(
                        move |_, window, cx| {
                            attach(cx);
                            text.update(cx, |text, cx| text.focus(window, cx));
                        },
                    ),
                ),
        )
}

fn states(window: &mut Window, cx: &mut App) -> Stack {
    let late = draft("pending", "I will be late.", window, cx);
    let closed = draft("closed", "", window, cx);
    Stack::new()
        .gap(Gap::Sm)
        .child(
            MessageComposer::new(&late)
                .label("Message to Mira")
                .pending(true),
        )
        .child(
            MessageComposer::new(&closed)
                .label("Message to a closed chat")
                .placeholder("This chat is closed")
                .disabled(true),
        )
}

fn reply(window: &mut Window, cx: &mut App) -> MessageComposer {
    let text = draft("map", "", window, cx);
    let quoted = window.use_keyed_state("quoted", cx, |_, _| true);
    let remove = {
        let quoted = quoted.clone();
        move |cx: &mut App| {
            quoted.update(cx, |quoted, cx| {
                *quoted = false;
                cx.notify();
            });
        }
    };
    let composer = MessageComposer::new(&text).label("Answer");
    let composer = if *quoted.read(cx) {
        let remove = remove.clone();
        composer.header(
            MessageQuote::new("quote", "Ada", "Can you bring the map?")
                .on_remove(move |_, cx| remove(cx)),
        )
    } else {
        composer
    };
    composer.on_send(move |_, _, cx| remove(cx))
}

fn files(window: &mut Window, cx: &mut App) -> MessageComposer {
    let text = draft("files", "", window, cx);
    let files = window.use_keyed_state("file-list", cx, |_, _| {
        vec![(0, SharedString::from("Route.pdf"), Some(48_200))]
    });
    let shown = files.read(cx).clone();
    let composer = MessageComposer::new(&text)
        .label("Message with files")
        .allow_empty(!shown.is_empty());
    let composer = if shown.is_empty() {
        composer
    } else {
        let files = files.clone();
        composer.header(
            AttachmentList::new(
                "attachments",
                shown.into_iter().map(|(id, name, size)| {
                    let file = Attachment::new(id.to_string(), name);
                    match size {
                        Some(size) => file.size(size),
                        None => file,
                    }
                }),
            )
            .on_remove(move |removed, _, cx| {
                files.update(cx, |files, cx| {
                    files.retain(|(id, _, _)| id.to_string() != removed.as_ref());
                    cx.notify();
                });
            }),
        )
    };
    let add = files.clone();
    composer
        .on_files(move |added, _, cx| {
            add.update(cx, |files, cx| {
                for file in added {
                    let id = files.iter().map(|(id, _, _)| id + 1).max().unwrap_or(0);
                    files.push(match file {
                        MessageFile::Path(path) => {
                            let name = path.file_name().unwrap_or_default().to_string_lossy();
                            let size = path.metadata().map(|file| file.len()).ok();
                            (id, name.into_owned().into(), size)
                        }
                        MessageFile::Image(image) => {
                            (id, "Picture".into(), Some(image.bytes.len() as u64))
                        }
                    });
                }
                cx.notify();
            });
        })
        .on_send(move |_, _, cx| {
            files.update(cx, |files, cx| {
                files.clear();
                cx.notify();
            });
        })
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let comment = draft("comment", "", window, cx);
    let message = draft("message", "", window, cx);
    let formatted = draft("formatted", "We start at **eleven**.", window, cx);
    page(window, cx)
        .child(wide_example("Basic", basic(window, cx)))
        .child(wide_example("Pending and error", pending(window, cx)))
        .child(wide_example("Controlled", controlled(window, cx)))
        .child(wide_example(
            "More buttons",
            MessageComposer::new(&comment)
                .label("Comment")
                .on_send(|_, _, _| {})
                .action(
                    icon_button("smile", "Add a smile", SMILE).on_click(move |_, window, cx| {
                        comment.update(cx, |comment, cx| comment.insert("🙂", window, cx));
                    }),
                ),
        ))
        .child(wide_example("Suggestions", suggestions(window, cx)))
        .child(wide_example("Attachments", attachments(window, cx)))
        .child(wide_example("States", states(window, cx)))
        .child(wide_example(
            "Translated",
            MessageComposer::new(&message)
                .label("Nachricht")
                .placeholder("Nachricht schreiben")
                .send_label("Senden")
                .on_send(|_, _, _| {}),
        ))
        .child(wide_example("Answer to a message", reply(window, cx)))
        .child(wide_example("Pasted and dropped files", files(window, cx)))
        .child(wide_example(
            "Formatting",
            MessageComposer::new(&formatted)
                .label("Formatted message")
                .formatting(true),
        ))
}
