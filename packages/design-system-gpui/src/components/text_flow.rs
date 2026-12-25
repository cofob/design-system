//! Text that contains links, code, and other small elements.

use gpui::{
    AnyElement, Div, ElementId, InteractiveElement as _, IntoElement, ParentElement as _, Role,
    SharedString, StatefulInteractiveElement as _, Styled as _, div, prelude::FluentBuilder as _,
};

/// A piece of a [`crate::Text`] or a [`crate::Heading`].
pub struct TextPart {
    label: SharedString,
    element: Option<AnyElement>,
}

impl TextPart {
    pub(crate) fn element(label: SharedString, element: impl IntoElement) -> Self {
        Self {
            label,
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
            group.push(element);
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
