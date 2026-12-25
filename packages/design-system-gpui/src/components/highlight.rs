use std::ops::Range;

use gpui::{
    App, ElementId, HighlightStyle, InteractiveElement as _, IntoElement, ParentElement as _,
    RenderOnce, Role, SharedString, StatefulInteractiveElement as _, Styled as _, StyledText,
    Window, div,
};
use gpui_kit::base::TestSupportExt as _;

use crate::{
    components::text_flow::TextPart,
    theme::{Theme, color},
};

/// A text with marks on the parts that match a search.
#[derive(IntoElement)]
pub struct Highlight {
    id: ElementId,
    text: SharedString,
    query: SharedString,
    case_sensitive: bool,
}

impl Highlight {
    #[track_caller]
    pub fn new(text: impl Into<SharedString>, query: impl Into<SharedString>) -> Self {
        Self {
            id: ElementId::CodeLocation(*std::panic::Location::caller()),
            text: text.into(),
            query: query.into(),
            case_sensitive: false,
        }
    }

    /// The default is the place in the source code. Set it for texts that you make in a loop.
    pub fn id(mut self, id: impl Into<ElementId>) -> Self {
        self.id = id.into();
        self
    }

    pub fn case_sensitive(mut self, case_sensitive: bool) -> Self {
        self.case_sensitive = case_sensitive;
        self
    }
}

impl From<Highlight> for TextPart {
    fn from(highlight: Highlight) -> Self {
        Self::element(highlight.text.clone(), highlight)
    }
}

/// The places of `query` in `text`.
pub(crate) fn matches(text: &str, query: &str, case_sensitive: bool) -> Vec<Range<usize>> {
    let same =
        |a: char, b: char| a == b || (!case_sensitive && a.to_lowercase().eq(b.to_lowercase()));
    let mut found = Vec::new();
    let mut start = 0;
    while !query.is_empty() && start < text.len() {
        let rest = &text[start..];
        let mut end = 0;
        let mut characters = rest.char_indices();
        let matched = query.chars().all(|expected| {
            characters.next().is_some_and(|(index, actual)| {
                end = index + actual.len_utf8();
                same(actual, expected)
            })
        });
        if matched {
            found.push(start..start + end);
            start += end;
        } else {
            start += rest.chars().next().map_or(1, char::len_utf8);
        }
    }
    found
}

impl RenderOnce for Highlight {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let palette = Theme::current(window, cx).palette;
        let mark = HighlightStyle {
            color: Some(color(palette.marker_contrast)),
            background_color: Some(color(palette.marker)),
            ..Default::default()
        };
        let marks: Vec<_> = matches(&self.text, self.query.trim(), self.case_sensitive)
            .into_iter()
            .map(|range| (range, mark))
            .collect();
        div()
            .id(self.id)
            .test_support()
            .role(Role::Label)
            .aria_value(self.text.clone())
            .min_w_0()
            .child(StyledText::new(self.text).with_highlights(marks))
    }
}

#[cfg(test)]
mod tests {
    use super::matches;

    #[test]
    fn finds_every_match() {
        assert_eq!(matches("Back up, then back", "back", false), [0..4, 14..18]);
        assert_eq!(matches("IT works, it is IT", "IT", true), [0..2, 16..18]);
        assert_eq!(matches("Éa éa", "éa", false), [0..3, 4..7]);
        assert!(matches("text", "", false).is_empty());
    }
}
