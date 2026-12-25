//! Texts about messages, times, and numbers.

use cofob_design_system::{NumberFormat, format_number};
use gpui::SharedString;
use jiff::{Timestamp, civil::Date, tz::TimeZone};
use markdown::{ParseOptions, mdast::Node, to_mdast};

use crate::{
    data::{
        people::{ME, find_username, first_name, person_name},
        stickers::find_sticker,
    },
    links::chat_link,
    types::{Chat, ChatKind, Message},
};

/// The time today, the day of this week, or the date.
pub fn time(time: Timestamp, now: Timestamp, zone: &TimeZone) -> String {
    let (time, today) = (
        time.to_zoned_datetime(zone.clone()),
        now.to_zoned_datetime(zone.clone()),
    );
    let days = (today.date() - time.date()).get_days();
    let format = match days {
        ..=0 => "%H:%M",
        1..7 => "%a",
        _ => "%-d %b",
    };
    time.strftime(format).to_string()
}

/// The day above the messages.
pub fn day(date: Date, now: Timestamp, zone: &TimeZone) -> SharedString {
    let today = now.to_zoned_datetime(zone.clone()).date();
    match (today - date).get_days() {
        0 => "Today".into(),
        1 => "Yesterday".into(),
        _ => date.strftime("%-d %B %Y").to_string().into(),
    }
}

pub fn duration(seconds: f32) -> String {
    let seconds = seconds.round() as u32;
    format!("{}:{:02}", seconds / 60, seconds % 60)
}

/// `1 message`, `2 messages`.
pub fn count(count: usize, name: &str) -> String {
    let number = format_number(count as f64, NumberFormat::default());
    let ending = if count == 1 { "" } else { "s" };
    format!("{number} {name}{ending}")
}

/// Text in one line, without the marks of Markdown. A comma separates the items of a list.
pub fn plain_text(text: &str) -> String {
    let mut plain = String::new();
    if let Ok(tree) = to_mdast(text, &ParseOptions::gfm()) {
        write_plain(&tree, &mut plain);
    }
    plain
}

fn write_plain(node: &Node, text: &mut String) {
    let separator = match node {
        Node::Root(_) | Node::Blockquote(_) | Node::ListItem(_) => " ",
        Node::List(_) => ", ",
        _ => "",
    };
    match node {
        Node::Text(node) => text.push_str(&node.value.replace('\n', " ")),
        Node::InlineCode(node) => text.push_str(&node.value),
        Node::Code(node) => text.push_str(&node.value.replace('\n', " ")),
        Node::Html(node) => text.push_str(&node.value),
        Node::Break(_) => text.push(' '),
        _ => {}
    }
    for (index, child) in node.children().into_iter().flatten().enumerate() {
        if index > 0 {
            text.push_str(separator);
        }
        write_plain(child, text);
    }
}

/// Makes links from names such as @ada. Code stays as it is.
pub fn link_names(text: &str) -> String {
    let mut result = String::new();
    let mut parts = text.split('`').peekable();
    let mut code = false;
    while let Some(part) = parts.next() {
        if code {
            result.push_str(part);
        } else {
            link_words(part, &mut result);
        }
        if parts.peek().is_some() {
            result.push('`');
            code = !code;
        }
    }
    result
}

fn link_words(text: &str, result: &mut String) {
    let mut rest = text;
    while let Some(start) = rest.find('@') {
        let free = rest[..start]
            .chars()
            .next_back()
            .is_none_or(|char| char.is_whitespace() || char == '(');
        let name = &rest[start + 1..];
        let end = name
            .find(|char: char| !(char.is_alphanumeric() || char == '_'))
            .unwrap_or(name.len());
        let name = &name[..end];
        result.push_str(&rest[..start]);
        match find_username(name).filter(|_| free) {
            Some(person) => {
                result.push_str(&format!("[@{name}]({})", chat_link(person.id, None)));
            }
            None => result.push_str(&rest[start..start + 1 + end]),
        }
        rest = &rest[start + 1 + end..];
    }
    result.push_str(rest);
}

/// Whether the message is only one to three emoji. They are large.
pub fn is_large_emoji(message: &Message) -> bool {
    let text = message.content.text.as_deref().unwrap_or_default();
    message.reply_to.is_none()
        && message.forwarded_from.is_none()
        && matches!(count_emoji(text), Some(1..=3))
}

/// The number of emoji, or nothing if there is other text.
fn count_emoji(text: &str) -> Option<usize> {
    let mut count = 0;
    let mut joined = false;
    for char in text.chars().filter(|char| !char.is_whitespace()) {
        match char {
            // The variant and the color of the skin belong to the emoji before them.
            '\u{fe0f}' | '\u{1f3fb}'..='\u{1f3ff}' if count > 0 => {}
            '\u{200d}' if count > 0 => {
                joined = true;
                continue;
            }
            '\u{1f000}'..='\u{1faff}' | '\u{2600}'..='\u{27bf}' | '\u{2b00}'..='\u{2bff}' => {
                count += usize::from(!joined);
            }
            _ => return None,
        }
        joined = false;
    }
    Some(count)
}

/// One line for the list of chats and for quotes.
pub fn summarize(message: &Message) -> String {
    let content = &message.content;
    let text = content.text.as_deref().map(plain_text).unwrap_or_default();
    if let Some(sticker) = &content.sticker {
        let emoji = find_sticker(sticker).map_or("", |(_, sticker)| sticker.emoji);
        return format!("{emoji} Sticker").trim_start().into();
    }
    if let Some(poll) = &content.poll {
        return format!("Poll: {}", poll.question);
    }
    if let Some(voice) = &content.voice {
        return format!("Voice message, {}", duration(voice.duration));
    }
    if !text.is_empty() {
        return text;
    }
    if let Some(contact) = &content.contact {
        return format!("Contact: {}", person_name(contact));
    }
    match content.photos.len() {
        0 => {}
        1 => return "Photo".into(),
        count => return format!("{count} photos"),
    }
    if content.video.is_some() {
        return "Video".into();
    }
    if !content.files.is_empty() {
        let names: Vec<&str> = content
            .files
            .iter()
            .map(|file| file.name.as_ref())
            .collect();
        return names.join(", ");
    }
    match &content.place {
        Some(place) => format!("Place: {}", place.name),
        None => "Message".into(),
    }
}

/// With the name of the author, where it is not clear.
pub fn summarize_in_chat(chat: &Chat, message: &Message) -> String {
    let text = summarize(message);
    let named = match chat.kind {
        ChatKind::Saved | ChatKind::Channel => false,
        ChatKind::Group => true,
        ChatKind::Person => message.author == ME,
    };
    if named && !message.event {
        format!("{}: {text}", first_name(&message.author))
    } else {
        text
    }
}

pub fn author_name(chat: &Chat, message: &Message) -> SharedString {
    if message.author == "channel" {
        chat.title.clone()
    } else {
        person_name(&message.author).into()
    }
}
