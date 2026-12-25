//! Text that contains links, code, and other small elements.

use gpui::{
    AnyElement, Div, ElementId, FontWeight, InteractiveElement as _, IntoElement,
    ParentElement as _, Pixels, Role, SharedString, Stateful, StatefulInteractiveElement as _,
    Styled, Window, div, prelude::FluentBuilder as _, px,
};

use crate::{
    components::selectable::{Selectable, run_text, selectable},
    scope::{self, scoped},
};

/// Text, or a small element in a text such as a [`crate::Link`], a [`crate::Badge`], or a [`crate::Kbd`].
#[derive(Default)]
pub struct TextPart {
    pub(crate) label: SharedString,
    pub(crate) element: Option<AnyElement>,
    pub(crate) style: PartStyle,
    /// The next part starts on a new line.
    pub(crate) line_break: bool,
}

/// The style of a piece of text.
#[derive(Clone, Copy, Default)]
pub(crate) struct PartStyle {
    pub(crate) strong: bool,
    pub(crate) emphasis: bool,
    pub(crate) strikethrough: bool,
}

impl PartStyle {
    fn is_plain(self) -> bool {
        !(self.strong || self.emphasis || self.strikethrough)
    }

    fn apply<E: Styled + IntoElement>(self, element: E) -> E {
        element
            .when(self.strong, |this| this.font_weight(FontWeight::BOLD))
            .when(self.emphasis, |this| this.italic())
            .when(self.strikethrough, |this| this.line_through())
    }
}

impl TextPart {
    pub fn new(text: impl Into<SharedString>) -> Self {
        Self {
            label: text.into(),
            ..Self::default()
        }
    }

    /// The next part starts on a new line.
    pub fn line_break() -> Self {
        Self {
            line_break: true,
            ..Self::default()
        }
    }

    pub fn strong(mut self) -> Self {
        self.style.strong = true;
        self
    }

    pub fn emphasis(mut self) -> Self {
        self.style.emphasis = true;
        self
    }

    pub fn strikethrough(mut self) -> Self {
        self.style.strikethrough = true;
        self
    }

    /// Any other element. The label is its text for screen readers.
    pub fn element(label: impl Into<SharedString>, element: impl IntoElement) -> Self {
        Self {
            label: label.into(),
            element: Some(element.into_any_element()),
            ..Self::default()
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
        Self::new(label)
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
    if let [part] = parts.as_slice()
        && part.element.is_none()
        && part.style.is_plain()
    {
        let text = parts.into_iter().next().expect("one part").label;
        return if accessible {
            container.child(gpui::Text::new(ElementId::from("text"), text))
        } else {
            container.child(run_text(text))
        };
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
        if part.line_break {
            lines = lines
                .child(unbreakable(&mut group))
                .child(div().w_full().h_0());
            continue;
        }
        if let Some(element) = part.element {
            let element = if alone { element } else { on_baseline(element) };
            group.push(if part.style.is_plain() {
                element
            } else {
                let place = div().min_w_0().max_w_full();
                part.style.apply(place).child(element).into_any_element()
            });
            continue;
        }
        for (position, word) in part.label.split_inclusive(' ').enumerate() {
            group.push(
                part.style
                    .apply(div())
                    .id(("text", index))
                    .when(accessible && position == 0, |this| {
                        this.role(Role::Label).aria_value(part.label.clone())
                    })
                    .child(run_text(word.to_string()))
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

/// Text of any length in one paragraph that a person can select.
pub(crate) fn paragraph(
    id: impl Into<ElementId>,
    container: Div,
    parts: Vec<TextPart>,
) -> Selectable {
    let content = match <[TextPart; 1]>::try_from(parts) {
        Ok([part]) if part.element.is_none() => {
            let style = part.style;
            container.child(
                style
                    .apply(div())
                    .id("text")
                    .role(Role::Label)
                    .aria_value(part.label.clone())
                    .child(run_text(part.label)),
            )
        }
        Ok(parts) => flow(container, parts.into(), true),
        Err(parts) => flow(container, parts, true),
    };
    selectable(id, content)
}
