use gpui::{
    AnyElement, App, ElementId, IntoElement, Refineable as _, RenderOnce, SharedString,
    StyleRefinement, Styled as _, Window, div,
};

use crate::{
    components::{
        children_and_styles,
        layout::{Align, Gap, List},
    },
    theme::{Theme, length},
};

/// Children in a column.
#[derive(IntoElement)]
pub struct Stack {
    gap: Gap,
    align: Align,
    list: List,
    style: StyleRefinement,
    children: Vec<AnyElement>,
}

children_and_styles!(Stack);

impl Default for Stack {
    fn default() -> Self {
        Self::new()
    }
}

impl Stack {
    pub fn new() -> Self {
        Self {
            gap: Gap::default(),
            align: Align::Stretch,
            list: List::default(),
            style: StyleRefinement::default(),
            children: Vec::new(),
        }
    }

    pub fn gap(mut self, gap: Gap) -> Self {
        self.gap = gap;
        self
    }

    pub fn align(mut self, align: Align) -> Self {
        self.align = align;
        self
    }

    /// Makes the children a list for screen readers.
    pub fn list(mut self, id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        self.list = List {
            id: Some(id.into()),
            label: Some(label.into()),
        };
        self
    }
}

impl RenderOnce for Stack {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let metrics = Theme::current(window, cx).metrics;
        let mut layout = self
            .align
            .apply(div().flex().flex_col().gap(length(self.gap.size(metrics))));
        layout.style().refine(&self.style);
        self.list.fill(layout, self.children)
    }
}
