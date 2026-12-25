use gpui::{
    AnyElement, App, ElementId, InteractiveElement as _, IntoElement, ParentElement as _,
    RenderOnce, Role, SharedString, StatefulInteractiveElement as _, Styled as _, Window, div,
    prelude::FluentBuilder as _,
};

use crate::{
    components::field::{Field, FieldPlace},
    scope::scoped,
    theme::{Theme, length},
};

/// Several controls with one label.
#[derive(IntoElement)]
pub struct FieldRow {
    id: ElementId,
    label: SharedString,
    hint: Option<SharedString>,
    error: Option<SharedString>,
    action: Option<AnyElement>,
    children: Vec<AnyElement>,
}

impl FieldRow {
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            hint: None,
            error: None,
            action: None,
            children: Vec::new(),
        }
    }

    pub fn hint(mut self, hint: impl Into<SharedString>) -> Self {
        self.hint = Some(hint.into());
        self
    }

    pub fn error(mut self, error: Option<impl Into<SharedString>>) -> Self {
        self.error = error.map(Into::into);
        self
    }

    /// A button at the end of the row.
    pub fn action(mut self, action: impl IntoElement) -> Self {
        self.action = Some(action.into_any_element());
        self
    }
}

impl gpui::ParentElement for FieldRow {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for FieldRow {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let metrics = Theme::current(window, cx).metrics;
        let about = self.error.clone().or(self.hint.clone());
        let row = div()
            .id(self.id)
            .role(Role::Group)
            .aria_label(self.label.clone())
            .when_some(about, |this, about| this.aria_description(about))
            .flex()
            .items_center()
            .w_full()
            .gap(length(metrics.space_2))
            .children(
                self.children
                    .into_iter()
                    .map(|child| scoped(child, |values| values.field = FieldPlace::Row)),
            )
            .children(
                self.action
                    .map(|action| div().flex_none().ml_auto().child(action)),
            );
        let mut field = Field::new(self.label).error(self.error).child(row);
        if let Some(hint) = self.hint {
            field = field.hint(hint);
        }
        field
    }
}
