use gpui::{
    AnyElement, App, ElementId, InteractiveElement as _, IntoElement, ParentElement as _,
    Refineable as _, RenderOnce, StyleRefinement, Styled as _, Window, div,
    prelude::FluentBuilder as _,
};

use crate::{
    components::{
        children_and_styles,
        layout::{Gap, with_width},
    },
    theme::{Theme, length},
};

/// The place of the side of a [`Split`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum SidePosition {
    #[default]
    Start,
    End,
}

/// What a [`Split`] does with its side when there is no space next to the content.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum NarrowSide {
    #[default]
    Stacked,
    Hidden,
}

/// Content with a narrow column next to it.
#[derive(IntoElement)]
pub struct Split {
    id: ElementId,
    side: AnyElement,
    side_position: SidePosition,
    side_width: Option<f32>,
    narrow_side: NarrowSide,
    gap: Gap,
    style: StyleRefinement,
    children: Vec<AnyElement>,
}

children_and_styles!(Split);

impl Split {
    pub fn new(id: impl Into<ElementId>, side: impl IntoElement) -> Self {
        Self {
            id: id.into(),
            side: side.into_any_element(),
            side_position: SidePosition::default(),
            side_width: None,
            narrow_side: NarrowSide::default(),
            gap: Gap::Lg,
            style: StyleRefinement::default(),
            children: Vec::new(),
        }
    }

    pub fn side_position(mut self, position: SidePosition) -> Self {
        self.side_position = position;
        self
    }

    /// In pixels at a zoom of 1. The default is 224, and less in a dense window.
    pub fn side_width(mut self, width: f32) -> Self {
        self.side_width = Some(width);
        self
    }

    pub fn narrow_side(mut self, narrow_side: NarrowSide) -> Self {
        self.narrow_side = narrow_side;
        self
    }

    pub fn gap(mut self, gap: Gap) -> Self {
        self.gap = gap;
        self
    }
}

impl RenderOnce for Split {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let metrics = Theme::current(window, cx).metrics;
        let side_width = self.side_width.unwrap_or(224. * metrics.density_scale);
        let mut layout = with_width(&self.id, window, cx, |width| {
            let wide = width >= 704.;
            let side = (wide || self.narrow_side == NarrowSide::Stacked).then(|| {
                div()
                    .min_w_0()
                    .when(wide, |this| this.flex_none().w(length(side_width)))
                    .child(self.side)
            });
            let content = div()
                .min_w_0()
                .when(wide, |this| this.flex_1())
                .children(self.children);
            let layout = div()
                .flex()
                .w_full()
                .gap(length(self.gap.size(metrics)))
                .when(!wide, |this| this.flex_col());
            match self.side_position {
                SidePosition::Start => layout.children(side).child(content),
                SidePosition::End => layout.child(content).children(side),
            }
        });
        layout.style().refine(&self.style);
        layout.id(self.id)
    }
}
