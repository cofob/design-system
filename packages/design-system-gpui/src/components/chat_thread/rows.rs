//! The groups of messages, and what changes between two lists of messages.

use std::{collections::HashMap, ops::Range};

use gpui::SharedString;
use jiff::{civil::Date, tz::TimeZone};

use super::{ChatMessage, ChatMessageVariant};

/// The place of a message in its group.
#[derive(Clone, Debug, PartialEq)]
pub(super) struct Row {
    pub(super) group_start: bool,
    pub(super) group_end: bool,
    /// The day, if the message is the first one of it.
    pub(super) date: Option<Date>,
}

/// Groups messages by author and day.
pub(super) fn rows(messages: &[ChatMessage], zone: &TimeZone) -> Vec<Row> {
    let mut current = None;
    let mut rows: Vec<Row> = Vec::with_capacity(messages.len());
    for (index, message) in messages.iter().enumerate() {
        let day = message
            .date_time
            .map(|time| time.to_zoned_datetime(zone.clone()).date());
        let date = day.filter(|_| day != current);
        current = day.or(current);
        let previous = index.checked_sub(1).map(|index| &messages[index]);
        let group_start = date.is_some()
            || previous.is_none_or(|previous| {
                previous.variant == ChatMessageVariant::Event
                    || message.variant == ChatMessageVariant::Event
                    || previous.author != message.author
                    || previous.own != message.own
            });
        if group_start && let Some(previous) = rows.last_mut() {
            previous.group_end = true;
        }
        rows.push(Row {
            group_start,
            group_end: index + 1 == messages.len(),
            date,
        });
    }
    rows
}

/// What a new list of messages replaces in the old one.
#[derive(Debug, Default, PartialEq)]
pub(super) struct Changes {
    /// Ranges of the old list and the number of messages that replace them. The last range is first.
    pub(super) splices: Vec<(Range<usize>, usize)>,
    /// The new messages after the last known one.
    pub(super) added: Range<usize>,
}

/// None for another conversation.
pub(super) fn changes(old: &[SharedString], new: &[SharedString]) -> Option<Changes> {
    let places: HashMap<_, _> = new.iter().enumerate().map(|(i, id)| (id, i)).collect();
    let (old_start, start) = old
        .iter()
        .enumerate()
        .find_map(|(index, id)| Some((index, *places.get(id)?)))?;
    let known = old[old_start..]
        .iter()
        .zip(&new[start..])
        .take_while(|(old, new)| old == new)
        .count();
    let (old_rest, rest) = (&old[old_start + known..], &new[start + known..]);
    let end = old_rest
        .iter()
        .rev()
        .zip(rest.iter().rev())
        .take_while(|(old, new)| old == new)
        .count();
    let splices = [
        (old_start + known..old.len() - end, rest.len() - end),
        (0..old_start, start),
    ]
    .into_iter()
    .filter(|(range, count)| !range.is_empty() || *count > 0)
    .collect();
    let (last_old, last) = old
        .iter()
        .enumerate()
        .filter_map(|(index, id)| Some((index, *places.get(id)?)))
        .max_by_key(|(_, place)| *place)?;
    // A message that takes the place of a removed one, such as a sent message with its final identifier, is not new.
    let replaced = old.len() - 1 - last_old;
    Some(Changes {
        splices,
        added: (last + 1 + replaced).min(new.len())..new.len(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn message(author: &'static str, time: Option<&str>) -> ChatMessage {
        let message = ChatMessage::new(author, author);
        match time {
            Some(time) => message.date_time(time.parse().expect("a time")),
            None => message,
        }
    }

    #[test]
    fn messages_make_groups() {
        let zone = TimeZone::fixed(jiff::tz::offset(2));
        let messages = [
            message("Mira", Some("2026-07-19T16:20:00Z")),
            message("Mira", Some("2026-07-19T16:21:00Z")),
            message("Mira", Some("2026-07-19T22:05:00Z")),
            message("Jonas", None),
            message("Jonas", None).own(true),
            message("Ada", None).variant(ChatMessageVariant::Event),
            message("Ada", None),
        ];
        let rows = rows(&messages, &zone);
        let flags: Vec<_> = rows
            .iter()
            .map(|row| (row.group_start, row.group_end))
            .collect();
        assert_eq!(
            flags,
            [
                (true, false),
                (false, true),
                (true, true),
                (true, true),
                (true, true),
                (true, true),
                (true, true)
            ]
        );
        let days: Vec<_> = rows
            .iter()
            .map(|row| row.date.map(|date| date.day()))
            .collect();
        assert_eq!(days, [Some(19), None, Some(20), None, None, None, None]);
    }

    fn ids(ids: &str) -> Vec<SharedString> {
        ids.chars().map(|id| id.to_string().into()).collect()
    }

    type Splices = Vec<(Range<usize>, usize)>;

    fn compare(old: &str, new: &str) -> Option<(Splices, Range<usize>)> {
        changes(&ids(old), &ids(new)).map(|changes| (changes.splices, changes.added))
    }

    #[test]
    fn a_list_shows_its_changes() {
        assert_eq!(compare("abc", "xyz"), None);
        assert_eq!(compare("abc", "abc"), Some((vec![], 3..3)));
        assert_eq!(compare("abc", "abcde"), Some((vec![(3..3, 2)], 3..5)));
        assert_eq!(compare("abc", "xyabc"), Some((vec![(0..0, 2)], 5..5)));
        assert_eq!(compare("abc", "abX"), Some((vec![(2..3, 1)], 3..3)));
        assert_eq!(compare("abc", "ac"), Some((vec![(1..2, 0)], 2..2)));
        assert_eq!(
            compare("abcd", "xabc"),
            Some((vec![(3..4, 0), (0..0, 1)], 4..4))
        );
        assert_eq!(
            compare("abcd", "cdef"),
            Some((vec![(4..4, 2), (0..2, 0)], 2..4))
        );
    }
}
