use gpui::{
    AnyElement, App, ElementId, IntoElement, Refineable as _, RenderOnce, SharedString,
    StyleRefinement, Styled as _, Window, div, prelude::FluentBuilder as _,
};

use crate::{
    components::{
        children_and_styles,
        layout::{Align, Gap, List},
    },
    theme::{Theme, length},
};

/// The place of the children in the direction of an [`Inline`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Justify {
    #[default]
    Start,
    Center,
    End,
    Between,
}

/// Children in a row.
#[derive(IntoElement)]
pub struct Inline {
    gap: Gap,
    align: Align,
    justify: Justify,
    wrap: bool,
    list: List,
    style: StyleRefinement,
    children: Vec<AnyElement>,
}

children_and_styles!(Inline);

impl Default for Inline {
    fn default() -> Self {
        Self::new()
    }
}

impl Inline {
    pub fn new() -> Self {
        Self {
            gap: Gap::default(),
            align: Align::Center,
            justify: Justify::default(),
            wrap: true,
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

    pub fn justify(mut self, justify: Justify) -> Self {
        self.justify = justify;
        self
    }

    /// Whether children move to the next line when the row is full. The default is `true`.
    pub fn wrap(mut self, wrap: bool) -> Self {
        self.wrap = wrap;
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

impl RenderOnce for Inline {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let metrics = Theme::current(window, cx).metrics;
        // The steps are smaller than in the other layouts.
        let gap = match self.gap {
            Gap::Md => metrics.space_3,
            Gap::Lg => metrics.space_6,
            Gap::Xl => metrics.space_10,
            gap => gap.size(metrics),
        };
        let layout = div()
            .flex()
            .gap(length(gap))
            .when(self.wrap, |this| this.flex_wrap());
        let layout = self.align.apply(layout);
        let mut layout = match self.justify {
            Justify::Start => layout,
            Justify::Center => layout.justify_center(),
            Justify::End => layout.justify_end(),
            Justify::Between => layout.justify_between(),
        };
        layout.style().refine(&self.style);
        self.list.fill(layout, self.children)
    }
}
