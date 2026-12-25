use cofob_design_system::{
    EmptyState, Heading, HeadingSize, Highlight, Listbox, ListboxItem, Size, Stack, Theme, length,
};
use gpui::{
    AnyElement, App, IntoElement as _, ParentElement as _, SharedString, Styled as _, Window, div,
};

use super::chat_avatar;
use crate::{
    data::people::contacts,
    format::{self, author_name, plain_text},
    store::Messenger,
    types::{Chat, ChatKind, Message},
};

/// The most messages in the results.
const LIMIT: usize = 40;

/// The part of the text around the first result.
fn cut(text: &str, query: &str) -> String {
    let lower = text.to_lowercase();
    let Some(found) = lower.find(&query.to_lowercase()) else {
        return text.into();
    };
    // The lengths of lower case letters can differ, so the characters count.
    let before = lower[..found].chars().count();
    if before <= 24 {
        return text.into();
    }
    let rest: String = text.chars().skip(before - 24).collect();
    let start = rest.find(' ').map_or(0, |space| space + 1);
    format!("…{}", &rest[start..])
}

type Open = fn(&SharedString, &mut Window, &mut App);

struct Group {
    title: SharedString,
    items: Vec<ListboxItem>,
    open: Open,
}

/// Chats, people, and messages with the text.
pub fn search_results(query: &SharedString, window: &Window, cx: &App) -> AnyElement {
    let messenger = Messenger::get(cx);
    let metrics = Theme::current(window, cx).metrics;
    let word = query.to_lowercase();
    let matches = |text: &str| text.to_lowercase().contains(&word);

    let chats: Vec<&Chat> = messenger
        .chats
        .iter()
        .filter(|chat| matches(&chat.title))
        .collect();
    let people = contacts().iter().filter(|person| {
        let known = chats.iter().any(|chat| chat.id == person.id);
        !known && (matches(person.name) || matches(&format!("@{}", person.username)))
    });
    let mut messages: Vec<(&Chat, &Message)> = messenger
        .chats
        .iter()
        .flat_map(|chat| {
            let list = messenger.list(&chat.id).iter();
            list.map(move |message| (chat, message.as_ref()))
        })
        .filter(|(_, message)| {
            let text = message.content.text.as_deref();
            !message.event && text.is_some_and(matches)
        })
        .collect();
    messages.sort_by_key(|(_, message)| std::cmp::Reverse(message.time));

    let title = match messages.len() {
        count if count > LIMIT => format!("Messages, {LIMIT} of {count}"),
        _ => "Messages".into(),
    };
    let found_messages = messages.into_iter().take(LIMIT).map(|(chat, message)| {
        let label = match chat.kind {
            ChatKind::Group => format!("{} · {}", author_name(chat, message), chat.title).into(),
            _ => chat.title.clone(),
        };
        let text = message.content.text.as_deref().unwrap_or_default();
        let zone = &messenger.options.time_zone;
        ListboxItem::new(format!("{}/{}", chat.id, message.id), label)
            .description(Highlight::new(cut(&plain_text(text), query), query.clone()))
            .meta(format::time(message.time, messenger.now(), zone))
    });
    let groups = [
        Group {
            title: "Chats".into(),
            items: chats
                .iter()
                .map(|chat| {
                    ListboxItem::new(chat.id.clone(), chat.title.clone())
                        .leading(chat_avatar(chat, Size::Sm))
                })
                .collect(),
            open: |id, _, cx| Messenger::change(cx, |messenger, cx| messenger.open_chat(id, cx)),
        },
        Group {
            title: "People".into(),
            items: people
                .map(|person| {
                    ListboxItem::new(person.id, person.name)
                        .description(format!("@{}", person.username))
                })
                .collect(),
            open: |id, _, cx| Messenger::change(cx, |messenger, cx| messenger.open_person(id, cx)),
        },
        Group {
            title: title.into(),
            items: found_messages.collect(),
            open: |id, _, cx| {
                if let Some((chat, message)) = id.split_once('/') {
                    Messenger::change(cx, |messenger, cx| {
                        messenger.open_message(chat, message, cx);
                    });
                }
            },
        },
    ];
    let mut groups = groups
        .into_iter()
        .enumerate()
        .filter(|(_, group)| !group.items.is_empty())
        .peekable();
    if groups.peek().is_none() {
        return EmptyState::new("No results").into_any_element();
    }
    div()
        .flex()
        .flex_col()
        .children(groups.map(|(index, group)| {
            let heading = Heading::new(group.title.clone())
                .id(("results-title", index))
                .size(HeadingSize::Sm);
            let list = Listbox::new(("results", index), group.title)
                .items(group.items)
                .value(Vec::<SharedString>::new())
                .open_on_click(true)
                .on_open(group.open);
            Stack::new()
                .gap(cofob_design_system::Gap::Xs)
                // It starts at the same line as the rows.
                .child(
                    div()
                        .px(length(metrics.space_3))
                        .pt(length(metrics.space_3))
                        .child(heading),
                )
                .child(list)
        }))
        .into_any_element()
}

#[cfg(test)]
mod tests {
    use super::cut;

    #[test]
    fn a_long_text_starts_near_the_result() {
        assert_eq!(cut("Bring the map", "map"), "Bring the map");
        assert_eq!(
            cut("The lake was warm and we walked home with the map", "map"),
            "…walked home with the map"
        );
    }
}
