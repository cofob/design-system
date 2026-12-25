use gpui::ParentElement as _;
use gpui::{
    AnyElement, App, ElementId, InteractiveElement as _, IntoElement, Refineable as _, RenderOnce,
    Role, SharedString, StatefulInteractiveElement as _, StyleRefinement, Styled as _, Window, div,
    prelude::FluentBuilder as _,
};

use crate::{
    components::{
        children_and_styles,
        layout::{Align, Gap, with_width},
    },
    theme::{Theme, length},
};

/// Children in columns of the same width. The number of columns follows the width of the grid.
#[derive(IntoElement)]
pub struct Grid {
    id: ElementId,
    columns: Option<u16>,
    min_column_width: Option<f32>,
    gap: Gap,
    align: Align,
    list: Option<SharedString>,
    style: StyleRefinement,
    children: Vec<AnyElement>,
}

children_and_styles!(Grid);

impl Grid {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            columns: None,
            min_column_width: None,
            gap: Gap::default(),
            align: Align::Stretch,
            list: None,
            style: StyleRefinement::default(),
            children: Vec::new(),
        }
    }

    /// The largest number of columns. Without it, one row takes all children that fit.
    pub fn columns(mut self, columns: u16) -> Self {
        self.columns = Some(columns);
        self
    }

    /// In pixels at a zoom of 1. The default is 224, and less in a dense window.
    pub fn min_column_width(mut self, width: f32) -> Self {
        self.min_column_width = Some(width);
        self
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
    pub fn list(mut self, label: impl Into<SharedString>) -> Self {
        self.list = Some(label.into());
        self
    }
}

impl RenderOnce for Grid {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let metrics = Theme::current(window, cx).metrics;
        let gap = self.gap.size(metrics);
        let min_width = self
            .min_column_width
            .unwrap_or(224. * metrics.density_scale);
        let most = self
            .columns
            .unwrap_or(self.children.len().try_into().unwrap_or(u16::MAX));
        let list = self.list;
        let mut layout = with_width(&self.id, window, cx, |width| {
            let fitting = ((width + gap) / (min_width + gap)) as u16;
            self.align
                .apply(div().grid().w_full())
                .min_w_0()
                .grid_cols(fitting.min(most).max(1))
                .gap(length(gap))
        });
        layout.style().refine(&self.style);
        layout
            .id(self.id)
            .when_some(list.clone(), |this, label| {
                this.role(Role::List).aria_label(label)
            })
            .children(self.children.into_iter().enumerate().map(|(index, child)| {
                div()
                    .id(("item", index))
                    // The child fills its cell.
                    .grid()
                    .grid_cols(1)
                    .min_w_0()
                    .when(list.is_some(), |this| this.role(Role::ListItem))
                    .child(child)
            }))
    }
}
