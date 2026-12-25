//! Shortcuts that add Markdown marks to a text.

use std::ops::Range;

use gpui::{App, Context, Entity, Keystroke, Modifiers, Window};
use gpui_kit::base::input::TextareaState;

/// A Markdown mark for a part of a text.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum TextMark {
    Bold,
    Italic,
    Strikethrough,
    Code,
}

impl TextMark {
    fn sign(self) -> &'static str {
        match self {
            Self::Bold => "**",
            Self::Italic => "*",
            Self::Strikethrough => "~~",
            Self::Code => "`",
        }
    }
}

/// What replaces a range of the text, and the bytes at both ends that stay outside of the selection.
#[derive(Debug, PartialEq)]
struct Edit {
    range: Range<usize>,
    text: String,
    inset: usize,
}

/// Adds a mark such as `**` on both sides of the selection, or removes it.
fn toggle_mark(value: &str, selection: Range<usize>, mark: &str) -> Edit {
    let Range { mut start, mut end } = selection;
    // A mark next to a space has no effect in Markdown.
    let selected = &value[start..end];
    let trimmed = selected.trim_start();
    start += selected.len() - trimmed.len();
    end = start + trimmed.trim_end().len();
    let text = &value[start..end];
    let symbol = mark.as_bytes()[0];
    // Number of the same symbols without a gap, so that `*` does not remove a part of `**`.
    let before = value.as_bytes()[..start]
        .iter()
        .rev()
        .take_while(|byte| **byte == symbol)
        .count();
    let after = value.as_bytes()[end..]
        .iter()
        .take_while(|byte| **byte == symbol)
        .count();
    let has = |count: usize| {
        if symbol == b'*' {
            count == 3 || count == mark.len()
        } else {
            count >= mark.len()
        }
    };
    if has(before) && has(after) {
        Edit {
            range: start - mark.len()..end + mark.len(),
            text: text.into(),
            inset: 0,
        }
    } else {
        Edit {
            range: start..end,
            text: format!("{mark}{text}{mark}"),
            inset: mark.len(),
        }
    }
}

/// Replaces a part of the text and selects another part, in one step of the history.
pub(crate) fn apply_edit(
    input: &mut TextareaState,
    range: Range<usize>,
    text: String,
    selection: Range<usize>,
    window: &mut Window,
    cx: &mut Context<TextareaState>,
) {
    input.begin_undo_group();
    input.set_selected_range(range, cx);
    input.replace(text, window, cx);
    input.set_selected_range(selection, cx);
    input.end_undo_group();
}

/// Handles a key press in a field with formatting. Returns whether it used the key.
pub(crate) fn formatting_key(
    input: &Entity<TextareaState>,
    key: &Keystroke,
    window: &mut Window,
    cx: &mut App,
) -> bool {
    let modifiers = key.modifiers;
    let command = Modifiers {
        shift: modifiers.shift,
        ..Modifiers::secondary_key(cx)
    };
    if modifiers != command || !input.read(cx).is_editable() {
        return false;
    }
    let mark = match (key.key.as_str(), modifiers.shift) {
        ("b", false) => TextMark::Bold,
        ("i", false) => TextMark::Italic,
        ("x", true) => TextMark::Strikethrough,
        ("m", true) => TextMark::Code,
        _ => return false,
    };
    toggle_text_mark(input, mark, window, cx);
    true
}

/// Adds the mark to the selection, or removes it.
fn toggle_text_mark(
    input: &Entity<TextareaState>,
    mark: TextMark,
    window: &mut Window,
    cx: &mut App,
) {
    input.update(cx, |input, cx| {
        let edit = toggle_mark(&input.value(), input.selected_range(), mark.sign());
        let selection =
            edit.range.start + edit.inset..edit.range.start + edit.text.len() - edit.inset;
        apply_edit(input, edit.range, edit.text, selection, window, cx);
    });
}

impl crate::TextareaState {
    /// Moves the caret to the end of the text. A new value puts it at the start.
    pub fn move_to_end(&self, cx: &mut App) {
        self.input.update(cx, |input, cx| {
            let end = input.value().len();
            input.set_selected_range(end..end, cx);
        });
    }

    /// Adds a Markdown mark on both sides of the selection, or removes it, and moves the focus to the text.
    pub fn toggle_text_mark(&self, mark: TextMark, window: &mut Window, cx: &mut App) {
        if self.input.read(cx).is_editable() {
            self.focus(window, cx);
            toggle_text_mark(&self.input, mark, window, cx);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn toggled(value: &str, selection: Range<usize>, mark: &str) -> (String, String) {
        let edit = toggle_mark(value, selection, mark);
        let selected = edit.text[edit.inset..edit.text.len() - edit.inset].to_string();
        let mut value = value.to_string();
        value.replace_range(edit.range, &edit.text);
        (value, selected)
    }

    #[test]
    fn a_mark_comes_and_goes() {
        let text = |value: &str, selected: &str| (value.to_string(), selected.to_string());
        assert_eq!(toggled("at ten", 2..6, "**"), text("at **ten**", "ten"));
        assert_eq!(toggled("at **ten**", 5..8, "**"), text("at ten", "ten"));
        assert_eq!(toggled("**ten**", 2..5, "*"), text("***ten***", "ten"));
        assert_eq!(toggled("***ten***", 3..6, "**"), text("*ten*", "ten"));
        assert_eq!(
            toggled("в десять", 3..15, "`"),
            text("в `десять`", "десять")
        );
        assert_eq!(toggled("", 0..0, "~~"), text("~~~~", ""));
    }
}
