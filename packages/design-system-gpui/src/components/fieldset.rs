use gpui::{
    AnyElement, App, ElementId, InteractiveElement as _, IntoElement, ParentElement as _,
    RenderOnce, Role, SharedString, StatefulInteractiveElement as _, Styled as _, Window, div,
    prelude::FluentBuilder as _,
};

use crate::{
    components::field::{FieldMessage, FieldPlace, field_label},
    scope::{self, scoped},
    theme::{Theme, length},
};

/// A group of fields with a title.
#[derive(IntoElement)]
pub struct Fieldset {
    id: ElementId,
    label: SharedString,
    description: Option<SharedString>,
    error: Option<SharedString>,
    disabled: bool,
    children: Vec<AnyElement>,
}

impl Fieldset {
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            description: None,
            error: None,
            disabled: false,
            children: Vec::new(),
        }
    }

    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.description = Some(description.into());
        self
    }

    pub fn error(mut self, error: Option<impl Into<SharedString>>) -> Self {
        self.error = error.map(Into::into);
        self
    }

    /// Disables all controls in the group.
    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }
}

impl gpui::ParentElement for Fieldset {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for Fieldset {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let metrics = theme.metrics;
        let disabled = self.disabled;
        let gap = match scope::values().field {
            FieldPlace::Side(_) => metrics.space_3,
            _ => metrics.space_4,
        };
        let content = div()
            .flex()
            .flex_col()
            .gap(length(gap))
            .children(self.children);
        let about = self.error.clone().or(self.description.clone());
        div()
            .id(self.id.clone())
            .role(Role::Group)
            .aria_label(self.label.clone())
            .when_some(about, |this, about| this.aria_description(about))
            .flex()
            .flex_col()
            .w_full()
            .gap(length(metrics.space_2))
            .child(field_label(self.label, false, &theme))
            .children(FieldMessage::new(&self.id, None, self.description, &theme))
            .children(FieldMessage::new(&self.id, self.error, None, &theme))
            .child(scoped(content, move |values| values.disabled |= disabled))
    }
}
