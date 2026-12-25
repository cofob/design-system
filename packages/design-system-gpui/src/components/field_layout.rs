use gpui::{
    AnyElement, App, ElementId, IntoElement, ParentElement as _, RenderOnce, Styled as _, Window,
    div,
};

use crate::{
    components::{field::FieldPlace, layout::with_width},
    scope::scoped,
    theme::{Theme, length},
};

/// Fields with their labels in a column at the side. In a narrow place the labels are above the fields.
#[derive(IntoElement)]
pub struct FieldLayout {
    id: ElementId,
    label_width: Option<f32>,
    children: Vec<AnyElement>,
}

impl FieldLayout {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            label_width: None,
            children: Vec::new(),
        }
    }

    /// The width of the labels in pixels. The default is 30% of the layout.
    pub fn label_width(mut self, width: f32) -> Self {
        self.label_width = Some(width);
        self
    }
}

impl gpui::ParentElement for FieldLayout {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for FieldLayout {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let metrics = Theme::current(window, cx).metrics;
        let em = metrics.font_md.large;
        with_width(&self.id, window, cx, |width| {
            let place = if width > 18. * em {
                let label = self.label_width;
                FieldPlace::Side(label.unwrap_or((width * 0.3).clamp(6. * em, 12. * em)))
            } else {
                FieldPlace::Column
            };
            div()
                .flex()
                .flex_col()
                .w_full()
                .gap(length(metrics.space_3))
                .children(
                    self.children
                        .into_iter()
                        .map(|child| scoped(child, move |values| values.field = place)),
                )
        })
    }
}
