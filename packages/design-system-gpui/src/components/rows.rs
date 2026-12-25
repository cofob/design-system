//! The keyboard and the pointer in a list of rows.

use std::time::{Duration, Instant};

use gpui::{Keystroke, SharedString};

/// The letters that the person types to find a row.
#[derive(Default)]
pub(crate) struct Typeahead {
    query: String,
    time: Option<Instant>,
}

impl Typeahead {
    /// The row that starts with the typed text. The same letter again finds the next row.
    pub(crate) fn find(
        &mut self,
        key: &Keystroke,
        labels: &[SharedString],
        current: Option<usize>,
    ) -> Option<usize> {
        let modifiers = key.modifiers;
        if modifiers.control || modifiers.platform || modifiers.alt || labels.is_empty() {
            return None;
        }
        let typed = key.key_char.as_deref().filter(|typed| {
            let mut letters = typed.chars();
            letters.next().is_some_and(|letter| !letter.is_control()) && letters.next().is_none()
        })?;
        let now = Instant::now();
        if self
            .time
            .is_none_or(|time| now - time > Duration::from_millis(500))
        {
            self.query.clear();
        }
        self.query.push_str(&typed.to_lowercase());
        self.time = Some(now);

        let first = self.query.chars().next()?;
        let repeated = self.query.chars().all(|letter| letter == first);
        let prefix = if repeated {
            first.to_string()
        } else {
            self.query.clone()
        };
        let start = current.map_or(0, |current| current + usize::from(repeated));
        (0..labels.len())
            .map(|offset| (start + offset) % labels.len())
            .find(|index| labels[*index].trim().to_lowercase().starts_with(&prefix))
    }
}

pub(crate) struct Row {
    pub(crate) id: SharedString,
    pub(crate) label: SharedString,
    pub(crate) selectable: bool,
}

/// How a click or a key changes the selection.
#[derive(Clone, Copy, Default)]
pub(crate) struct Selecting {
    /// Adds or removes the row.
    pub(crate) toggle: bool,
    /// Selects the rows from the last selected one to this one.
    pub(crate) extend: bool,
}

/// What a list remembers between frames.
#[derive(Default)]
pub(crate) struct RowsMemory {
    pub(crate) focused: Option<SharedString>,
    anchor: Option<SharedString>,
    typeahead: Typeahead,
}

impl RowsMemory {
    /// The row with the focus: the last one, the selected one, or the first one.
    pub(crate) fn current(&self, rows: &[Row], value: &[SharedString]) -> Option<usize> {
        let find = |id: Option<&SharedString>| rows.iter().position(|row| Some(&row.id) == id);
        find(self.focused.as_ref())
            .or_else(|| find(value.last()))
            .or((!rows.is_empty()).then_some(0))
    }

    /// The selection after a click or a key at the row.
    pub(crate) fn select(
        &mut self,
        rows: &[Row],
        value: &[SharedString],
        index: usize,
        multiple: bool,
        how: Selecting,
    ) -> Option<Vec<SharedString>> {
        let row = rows.get(index).filter(|row| row.selectable)?;
        let next = if multiple && how.extend {
            let anchor = self.anchor.as_ref().or(value.last());
            let start = rows
                .iter()
                .position(|row| Some(&row.id) == anchor)
                .unwrap_or(index);
            // The row at the end of the range is the active one.
            rows[start.min(index)..=start.max(index)]
                .iter()
                .filter(|other| other.selectable && other.id != row.id)
                .chain([row])
                .map(|row| row.id.clone())
                .collect()
        } else {
            self.anchor = Some(row.id.clone());
            if multiple && how.toggle {
                super::value::toggled(value, &row.id)
            } else {
                vec![row.id.clone()]
            }
        };
        (next != value).then_some(next)
    }

    /// Handles a key. Returns whether the list uses it, and the new selection.
    pub(crate) fn key(
        &mut self,
        rows: &[Row],
        value: &[SharedString],
        key: &Keystroke,
        multiple: bool,
        typeahead: bool,
    ) -> (bool, Option<Vec<SharedString>>) {
        let unused = (false, None);
        let Some(current) = self.current(rows, value) else {
            return unused;
        };
        let modifiers = key.modifiers;
        if modifiers.alt || modifiers.function {
            return unused;
        }
        let command = modifiers.control || modifiers.platform;
        let target = match key.key.as_str() {
            "down" => (current + 1).min(rows.len() - 1),
            "up" => current.saturating_sub(1),
            "home" => 0,
            "end" => rows.len() - 1,
            "space" => {
                let how = Selecting {
                    toggle: !modifiers.shift,
                    extend: modifiers.shift,
                };
                self.focused = Some(rows[current].id.clone());
                return (true, self.select(rows, value, current, multiple, how));
            }
            "a" if command && !modifiers.shift && multiple => {
                let all: Vec<SharedString> = rows
                    .iter()
                    .filter(|row| row.selectable)
                    .map(|row| row.id.clone())
                    .collect();
                let new = all.iter().any(|id| !value.contains(id));
                return (true, new.then_some(all));
            }
            _ if typeahead => {
                let labels: Vec<SharedString> = rows.iter().map(|row| row.label.clone()).collect();
                let Some(found) = self.typeahead.find(key, &labels, Some(current)) else {
                    return unused;
                };
                self.focused = Some(rows[found].id.clone());
                let selected = self.select(rows, value, found, multiple, Selecting::default());
                return (true, selected);
            }
            _ => return unused,
        };
        self.focused = Some(rows[target].id.clone());
        // With Control or Command only the focus moves.
        let selected = (!command)
            .then(|| {
                let how = Selecting {
                    toggle: false,
                    extend: modifiers.shift,
                };
                self.select(rows, value, target, multiple, how)
            })
            .flatten();
        (true, selected)
    }
}
