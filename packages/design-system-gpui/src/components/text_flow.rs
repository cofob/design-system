//! Text that contains links, code, and other small elements.

use gpui::{
    AnyElement, Div, ElementId, InteractiveElement as _, IntoElement, ParentElement as _, Pixels,
    Role, SharedString, Stateful, StatefulInteractiveElement as _, Styled as _, Window, div,
    prelude::FluentBuilder as _, px,
};

use crate::scope::{self, scoped};

/// Text, or a small element in a text such as a [`crate::Link`], a [`crate::Badge`], or a [`crate::Kbd`].
pub struct TextPart {
    pub(crate) label: SharedString,
    pub(crate) element: Option<AnyElement>,
}

impl TextPart {
    /// Any other element. The label is its text for screen readers.
    pub fn element(label: impl Into<SharedString>, element: impl IntoElement) -> Self {
        Self {
            label: label.into(),
            element: Some(element.into_any_element()),
        }
    }
}

impl From<&'static str> for TextPart {
    fn from(text: &'static str) -> Self {
        SharedString::from(text).into()
    }
}

impl From<String> for TextPart {
    fn from(text: String) -> Self {
        SharedString::from(text).into()
    }
}

impl From<SharedString> for TextPart {
    fn from(label: SharedString) -> Self {
        Self {
            label,
            element: None,
        }
    }
}

/// One part in a container of its own. A text is a node for screen readers.
pub(crate) fn line(id: impl Into<ElementId>, container: Div, part: TextPart) -> Stateful<Div> {
    flow(container, vec![part], true).id(id)
}

/// The text of all parts.
pub(crate) fn label(parts: &[TextPart]) -> SharedString {
    match parts {
        [part] => part.label.clone(),
        parts => parts
            .iter()
            .map(|part| part.label.as_ref())
            .collect::<String>()
            .into(),
    }
}

/// Puts a small element on the baseline of the text around it.
pub(crate) fn on_baseline(element: AnyElement) -> AnyElement {
    scoped(element, |values| values.inline = true).into_any_element()
}

/// How far an element must move up to be on the baseline of the text around it. gpui aligns the bottoms of the lines.
pub(crate) fn raise(font_size: Pixels, line_height: f32, window: &Window) -> Pixels {
    if !scope::values().inline {
        return px(0.);
    }
    let style = window.text_style();
    let outer_size = style.font_size.to_pixels(window.rem_size());
    let outer_height = style
        .line_height
        .to_pixels(style.font_size, window.rem_size());
    // The ascent and the descent of Manrope.
    let below = |size: Pixels, height: Pixels| (height - size * 1.366) / 2. + size * 0.3;
    below(outer_size, outer_height) - below(font_size, font_size * line_height)
}

/// Puts the parts into `container` and wraps them between words.
///
/// With `accessible`, each piece of text is a node for screen readers. Otherwise the container has the label.
pub(crate) fn flow(container: Div, parts: Vec<TextPart>, accessible: bool) -> Div {
    if parts.len() == 1 && parts[0].element.is_none() {
        let text = parts.into_iter().next().expect("one part").label;
        return container.child(if accessible {
            gpui::Text::new(ElementId::from("text"), text)
        } else {
            gpui::Text::new_inaccessible(text)
        });
    }
    let alone = parts.len() == 1;
    let mut lines = container.flex().flex_wrap().items_baseline();
    // Pieces without a space between them stay on one line.
    let mut group: Vec<AnyElement> = Vec::new();
    let unbreakable = |group: &mut Vec<AnyElement>| {
        div()
            .flex()
            .items_baseline()
            .min_w_0()
            .max_w_full()
            .children(std::mem::take(group))
    };
    for (index, part) in parts.into_iter().enumerate() {
        if let Some(element) = part.element {
            group.push(if alone { element } else { on_baseline(element) });
            continue;
        }
        for (position, word) in part.label.split_inclusive(' ').enumerate() {
            group.push(
                div()
                    .id(("text", index))
                    .when(accessible && position == 0, |this| {
                        this.role(Role::Label).aria_value(part.label.clone())
                    })
                    .child(SharedString::from(word.to_string()))
                    .into_any_element(),
            );
            if word.ends_with(' ') {
                lines = lines.child(unbreakable(&mut group));
            }
        }
    }
    if !group.is_empty() {
        lines = lines.child(unbreakable(&mut group));
    }
    lines
}
