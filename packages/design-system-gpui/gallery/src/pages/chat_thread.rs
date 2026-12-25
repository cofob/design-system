use std::{rc::Rc, time::Duration};

use cofob_design_system::{
    Button, ButtonVariant, ChatAuthors, ChatMessage, ChatMessageStatus, ChatMessageVariant,
    ChatThread, ChatThreadLabels, Gap, Inline, Kbd, LinkPreview, MessageComposer, MessageQuote,
    Panel, PanelPadding, Reaction, Reactions, Size, Stack, Text, length,
};
use gpui::{
    App, Div, Entity, ParentElement as _, SharedString, Styled as _, Window, div,
    img, px,
};
use jiff::{
    Timestamp,
    civil::date,
    tz::{TimeZone, offset},
};

use super::message_composer::draft;
use crate::{
    drawings::{fox, heart},
    example::{page, wide_example},
};

fn message(id: impl ToString, author: &'static str, text: impl Into<SharedString>) -> ChatMessage {
    ChatMessage::new(id.to_string(), author).text(text)
}

fn time(time: &str) -> Timestamp {
    time.parse().expect("the time is valid")
}

/// The time in Berlin in July.
fn berlin() -> TimeZone {
    TimeZone::fixed(offset(2))
}

/// Changes a value after a time.
fn later<T: 'static>(
    state: &Entity<T>,
    delay: Duration,
    change: impl FnOnce(&mut T) + 'static,
    cx: &mut App,
) {
    let state = state.clone();
    cx.spawn(async move |cx| {
        cx.background_executor().timer(delay).await;
        state.update(cx, |state, cx| {
            change(state);
            cx.notify();
        });
    })
    .detach();
}

fn change<T: 'static>(state: &Entity<T>, cx: &mut App, change: impl FnOnce(&mut T)) {
    state.update(cx, |state, cx| {
        change(state);
        cx.notify();
    });
}

fn basic() -> ChatThread {
    ChatThread::new("basic", "Release discussion").messages([
        message(1, "Mira", "The build is green again.").timestamp("09:41"),
        message(2, "Mira", "Can you review the notes?").timestamp("09:42"),
        message(3, "Jonas", "Yes, I will do it before lunch.")
            .timestamp("09:44")
            .own(true),
    ])
}

fn links() -> ChatThread {
    ChatThread::new("links", "Reports").messages([
        message(1, "Mira", "The report is ready.").link(
            "July report",
            "https://design.cofob.dev/components/chat-thread/",
        ),
        message(2, "Jonas", "")
            .external_link("https://example.com/", "https://example.com/")
            .own(true),
    ])
}

fn content() -> ChatThread {
    ChatThread::new("content", "Tips").messages([
        message(1, "Jonas", "Press / to search.").body(|window, _| {
            div()
                .flex()
                .items_center()
                .gap(window.rem_size() * 0.25)
                .child("Press")
                .child(Kbd::new("/"))
                .child("to search.")
        }),
    ])
}

fn parts() -> ChatThread {
    ChatThread::new("parts", "Route").messages([
        message("route", "Ada", "Here is the route.")
            .date_time(time("2026-07-19T09:41:00Z"))
            .body(|_, _| {
                div()
                    .flex()
                    .flex_col()
                    .gap(length(6.))
                    .child("Here is the route.")
                    .child(
                        LinkPreview::new("walks", "Ten short walks")
                            .href("https://design.cofob.dev/")
                            .description("Routes that start at a station.")
                            .site("walks.example"),
                    )
                    .child(Reactions::new(
                        "reactions",
                        [Reaction::new("thumbs-up", "Thumbs up", "👍", 3)],
                    ))
            }),
        message("answer", "Jonas", "Thank you!")
            .own(true)
            .date_time(time("2026-07-19T09:42:00Z"))
            .body(|_, _| {
                div()
                    .flex()
                    .flex_col()
                    .gap(length(6.))
                    .child(MessageQuote::new("quote", "Ada", "Here is the route."))
                    .child("Thank you!")
            }),
    ])
}

fn dates() -> ChatThread {
    ChatThread::new("dates", "Release dates")
        .messages([
            message(1, "Mira", "The build is green again.").date_time(time("2026-07-19T16:20:00Z")),
            message(2, "Mira", "I will release it now.").date_time(time("2026-07-20T07:05:00Z")),
            message(3, "Jonas", "Good.")
                .date_time(time("2026-07-20T07:12:00Z"))
                .own(true),
        ])
        .time_zone(berlin())
        .format_date(|day| {
            if day == date(2026, 7, 20) {
                "Today".into()
            } else {
                day.strftime("%-d %B %Y").to_string().into()
            }
        })
        .format_time(|time| time.strftime("%H:%M").to_string().into())
}

fn status(window: &mut Window, cx: &mut App) -> ChatThread {
    let state = window.use_keyed_state("status", cx, |_, _| ChatMessageStatus::Failed);
    let late = *state.read(cx);
    ChatThread::new("status-thread", "Travel")
        .messages([
            message(1, "Jonas", "I am on the train.")
                .timestamp("09:41")
                .own(true)
                .status(ChatMessageStatus::Sent),
            message(2, "Jonas", "I will be late.")
                .timestamp("09:44")
                .own(true)
                .status(late),
        ])
        .on_retry(move |_, _, cx| {
            change(&state, cx, |status| *status = ChatMessageStatus::Sending);
            later(
                &state,
                Duration::from_secs(1),
                |status| *status = ChatMessageStatus::Sent,
                cx,
            );
        })
}

fn actions(window: &mut Window, cx: &mut App) -> Stack {
    let answered = window.use_keyed_state("answered", cx, |_, _| None::<SharedString>);
    let label = answered
        .read(cx)
        .as_ref()
        .map(|text| Text::new(format!("Answer to: {text}")));
    Stack::new()
        .gap(Gap::Sm)
        .child(
            ChatThread::new("actions", "Team")
                .messages([
                    message(1, "Mira", "The meeting is at ten."),
                    message(2, "Jonas", "I will be there.").own(true),
                ])
                .actions(move |message, _, _| {
                    let (answered, text) = (answered.clone(), message.text.clone());
                    Button::new("answer", "Answer")
                        .size(Size::Sm)
                        .variant(ButtonVariant::Ghost)
                        .accessibility_label(format!("Answer {}", message.author))
                        .on_click(move |_, _, cx| {
                            change(&answered, cx, |answered| *answered = Some(text.clone()));
                        })
                }),
        )
        .children(label)
}

fn scrollable(window: &mut Window, cx: &mut App) -> Stack {
    let texts = [
        "The tests run.",
        "Two tests fail.",
        "I look at the log.",
        "The port is in use.",
        "I changed the port.",
        "All tests pass.",
    ];
    // The number of the first message, and the messages.
    let state = window.use_keyed_state("run", cx, |_, _| {
        let messages: Vec<_> = (0..).zip(texts).map(|(id, text)| message(id, "Mira", text)).collect();
        (0, messages)
    });
    let older = state.clone();
    let messages = state.read(cx).1.clone();
    Stack::new()
        .gap(Gap::Sm)
        .child(
            ChatThread::new("scrollable", "Test run")
                .messages(messages)
                .scrollable(true)
                .max_height(length(256.)),
        )
        .child(
            Inline::new()
                .gap(Gap::Sm)
                .child(
                    Button::new("older", "Load older messages")
                        .variant(ButtonVariant::Secondary)
                        .on_click(move |_, _, cx| {
                            change(&older, cx, |(first, messages)| {
                                *first -= 3;
                                let added = (*first..*first + 3)
                                    .map(|id| message(id, "Mira", "An older message."));
                                messages.splice(0..0, added);
                            });
                        }),
                )
                .child(
                    Button::new("receive", "Receive a message")
                        .variant(ButtonVariant::Secondary)
                        .on_click(move |_, _, cx| {
                            change(&state, cx, |(first, messages)| {
                                let id = *first + messages.len() as i32;
                                messages.push(message(id, "Mira", "The next run starts."));
                            });
                        }),
                ),
        )
}

fn composer(window: &mut Window, cx: &mut App) -> Stack {
    let text = draft("support", "", window, cx);
    let state = window.use_keyed_state("support-messages", cx, |_, _| {
        (
            vec![message(1, "Mira", "Hello. What is the order number?")],
            Vec::<SharedString>::new(),
        )
    });
    let (messages, typing) = state.read(cx).clone();
    Stack::new()
        .gap(Gap::Sm)
        .child(
            ChatThread::new("composer", "Support")
                .messages(messages)
                .typing(typing)
                .scrollable(true),
        )
        .child(
            MessageComposer::new(&text)
                .label("Message to support")
                .on_send(move |text, _, cx| {
                    change(&state, cx, |(messages, typing)| {
                        messages.push(message(messages.len() + 1, "Jonas", text).own(true));
                        *typing = vec!["Mira".into()];
                    });
                    later(
                        &state,
                        Duration::from_millis(1500),
                        |(messages, typing)| {
                            typing.clear();
                            let id = messages.len() + 1;
                            messages.push(message(id, "Mira", "Thank you. I will check it."));
                        },
                        cx,
                    );
                }),
        )
}

fn panel(window: &mut Window, cx: &mut App) -> Div {
    let text = draft("tests", "", window, cx);
    let messages = window.use_keyed_state("tests-messages", cx, |_, _| {
        vec![
            message(1, "Mira", "The tests run."),
            message(2, "Mira", "Two tests fail."),
            message(3, "Jonas", "The port is in use.").own(true),
            message(4, "Mira", "All tests pass."),
        ]
    });
    let shown = messages.read(cx).clone();
    div().w_full().h(length(320.)).child(
        Panel::new("panel")
            .title("Tests")
            .padding(PanelPadding::None)
            .scrollable(false)
            .footer(
                MessageComposer::new(&text)
                    .label("Message to tests")
                    .on_send(move |text, _, cx| {
                        change(&messages, cx, |messages| {
                            messages.push(message(messages.len() + 1, "Jonas", text).own(true));
                        });
                    }),
            )
            .child(
                ChatThread::new("panel-thread", "Messages in tests")
                    .messages(shown)
                    .full_height(true),
            ),
    )
}

fn translated(window: &mut Window, cx: &mut App) -> ChatThread {
    let status = window.use_keyed_state("gesendet", cx, |_, _| ChatMessageStatus::Failed);
    let shown = *status.read(cx);
    ChatThread::new("labels", "Reise")
        .messages([message(1, "Jonas", "Ich komme später.")
            .date_time(time("2026-07-20T07:12:00Z"))
            .own(true)
            .status(shown)])
        .time_zone(berlin())
        .format_date(|day| day.strftime("%d.%m.%Y").to_string().into())
        .format_time(|time| time.strftime("%H:%M").to_string().into())
        .typing(["Mira"])
        .labels(ChatThreadLabels {
            sending: "Wird gesendet".into(),
            sent: "Gesendet".into(),
            failed: "Nicht gesendet".into(),
            retry: "Erneut senden".into(),
            new_messages: "Neue Nachrichten".into(),
            typing: Rc::new(|names| format!("{} schreibt", names.join(", ")).into()),
            ..ChatThreadLabels::default()
        })
        .on_retry(move |_, _, cx| change(&status, cx, |status| *status = ChatMessageStatus::Sent))
}

fn message_types() -> ChatThread {
    ChatThread::new("types", "Walk").messages([
        message("joined", "Ada", "Ada joined the group").variant(ChatMessageVariant::Event),
        message("photo", "Ada", "Red heart")
            .body(|_, _| img(heart()).size(px(100.)))
            .variant(ChatMessageVariant::Plain),
        message("plan", "Jonas", "We start at eleven.")
            .own(true)
            .edited(true)
            .status(ChatMessageStatus::Read)
            .date_time(time("2026-07-19T09:41:00Z")),
    ])
}

fn unread() -> ChatThread {
    let messages: Vec<_> = (0..12)
        .map(|index| {
            let author = if index % 3 == 0 { "Noor" } else { "Ada" };
            message(index + 1, author, format!("Message {}", index + 1))
        })
        .collect();
    ChatThread::new("unread", "Garden")
        .messages(messages)
        .unread_from("6")
        .scrollable(true)
        .on_jump_to_end(|_, _| {})
        .max_height(length(256.))
}

fn selection(window: &mut Window, cx: &mut App) -> Stack {
    let selected = window.use_keyed_state("selected", cx, |_, _| vec![SharedString::from("1")]);
    let shown = selected.read(cx).clone();
    let label = format!("{} selected", shown.len());
    Stack::new()
        .gap(Gap::Sm)
        .child(
            ChatThread::new("selection", "House")
                .messages([
                    message(1, "Ada", "The door code is 4711."),
                    message(2, "Jonas", "Thank you.").own(true),
                ])
                .selected(shown)
                .on_selected_change(move |next, _, cx| {
                    change(&selected, cx, |selected| *selected = next.to_vec());
                }),
        )
        .child(Text::new(label))
}

/// A part of 2000 messages.
fn long(window: &mut Window, cx: &mut App) -> ChatThread {
    const COUNT: usize = 2000;
    const PART: usize = 80;
    let create = |start: usize| -> (usize, Rc<[ChatMessage]>) {
        let messages = (start..start + PART).map(|index| {
            let own = index % 5 == 0;
            let author = if own { "Jonas" } else { "Ada" };
            message(index + 1, author, format!("Message {}", index + 1)).own(own)
        });
        (start, messages.collect())
    };
    let state = window.use_keyed_state("long-messages", cx, |_, _| create(COUNT - PART));
    let (start, messages) = state.read(cx).clone();
    let go = |start: usize| {
        let state = state.clone();
        move |_: &mut Window, cx: &mut App| change(&state, cx, |state| *state = create(start))
    };
    let mut thread = ChatThread::new("long", "Project")
        .messages(messages)
        .scrollable(true)
        .focusable_messages(true)
        .on_jump_to_end(go(COUNT - PART))
        .max_height(length(320.));
    if start > 0 {
        thread = thread.on_load_older(go(start.saturating_sub(40)));
    }
    if start < COUNT - PART {
        thread = thread.on_load_newer(go(start + 40));
    }
    thread
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    page(window, cx)
        .child(wide_example("Basic", basic()))
        .child(wide_example(
            "Avatars",
            ChatThread::new("avatars", "Garden chat")
                .messages([message(1, "Fox", "I am at the gate.").avatar(fox())]),
        ))
        .child(wide_example("Links", links()))
        .child(wide_example("Rich content", content()))
        .child(wide_example("Quote, link, and reactions", parts()))
        .child(wide_example("Dates", dates()))
        .child(wide_example(
            "Typing",
            ChatThread::new("typing", "Meeting")
                .messages([message(1, "Jonas", "When do we meet?").own(true)])
                .typing(["Mira", "Ada"]),
        ))
        .child(wide_example("Send status", status(window, cx)))
        .child(wide_example("Message actions", actions(window, cx)))
        .child(wide_example("Scrollable", scrollable(window, cx)))
        .child(wide_example("With a composer", composer(window, cx)))
        .child(wide_example("In a panel", panel(window, cx)))
        .child(wide_example("Translated", translated(window, cx)))
        .child(wide_example("Message types", message_types()))
        .child(wide_example(
            "Without names",
            ChatThread::new("authors", "Ada")
                .authors(ChatAuthors::None)
                .messages([
                    message(1, "Ada", "Are you at home?"),
                    message(2, "Jonas", "In ten minutes.").own(true),
                ]),
        ))
        .child(wide_example("New messages", unread()))
        .child(wide_example("Selected messages", selection(window, cx)))
        .child(wide_example("Long conversation", long(window, cx)))
}
