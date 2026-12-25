use gpui::{
    App, ElementId, FontWeight, InteractiveElement as _, IntoElement, ParentElement as _,
    RenderOnce, Role, SharedString, StatefulInteractiveElement as _, Styled as _, TextAlign,
    Window, div, prelude::FluentBuilder as _,
};

use crate::{
    components::{
        layout::with_width,
        text_flow::{TextPart, line, on_baseline},
    },
    theme::{Theme, color, length},
    tokens::{FONT_WEIGHT_MEDIUM, FONT_WEIGHT_NORMAL, FONT_WEIGHT_SEMIBOLD},
};

/// The place of the values in a [`DescriptionList`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum DescriptionListLayout {
    /// Below the names.
    #[default]
    Stacked,
    /// After the names.
    SideBySide,
}

/// A name and its values in a [`DescriptionList`].
pub struct DescriptionItem {
    term: SharedString,
    detail: Option<SharedString>,
    values: Vec<TextPart>,
    total: bool,
}

impl DescriptionItem {
    pub fn new(term: impl Into<SharedString>, value: impl Into<TextPart>) -> Self {
        Self {
            term: term.into(),
            detail: None,
            values: vec![value.into()],
            total: false,
        }
    }

    /// Another value of the same name.
    pub fn value(mut self, value: impl Into<TextPart>) -> Self {
        self.values.push(value.into());
        self
    }

    /// A text after the name.
    pub fn detail(mut self, detail: impl Into<SharedString>) -> Self {
        self.detail = Some(detail.into());
        self
    }

    /// Makes the row stronger than the others.
    pub fn total(mut self, total: bool) -> Self {
        self.total = total;
        self
    }
}

/// Names with their values.
#[derive(IntoElement)]
pub struct DescriptionList {
    id: ElementId,
    items: Vec<DescriptionItem>,
    layout: DescriptionListLayout,
    divided: bool,
    align_end: bool,
    term_width: Option<f32>,
    min_column_width: Option<f32>,
}

impl DescriptionList {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            items: Vec::new(),
            layout: DescriptionListLayout::default(),
            divided: false,
            align_end: false,
            term_width: None,
            min_column_width: None,
        }
    }

    pub fn item(mut self, item: DescriptionItem) -> Self {
        self.items.push(item);
        self
    }

    pub fn layout(mut self, layout: DescriptionListLayout) -> Self {
        self.layout = layout;
        self
    }

    /// Draws a line between the rows.
    pub fn divided(mut self, divided: bool) -> Self {
        self.divided = divided;
        self
    }

    /// Puts the values at the end of the rows, for example for numbers.
    pub fn align_end(mut self, align_end: bool) -> Self {
        self.align_end = align_end;
        self
    }

    /// The width of the names in [`DescriptionListLayout::SideBySide`], in pixels at a zoom of 1.
    pub fn term_width(mut self, width: f32) -> Self {
        self.term_width = Some(width);
        self
    }

    /// Shows the items in columns that are at least this wide, in pixels at a zoom of 1.
    pub fn min_column_width(mut self, width: f32) -> Self {
        self.min_column_width = Some(width);
        self
    }
}

impl RenderOnce for DescriptionList {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let side = self.layout == DescriptionListLayout::SideBySide;
        let term_width = self.term_width.unwrap_or(192. * metrics.density_scale);
        let (column_gap, row_gap) = match (self.divided, side) {
            (true, _) => (0., 0.),
            (false, true) => (metrics.space_4, metrics.space_3),
            (false, false) => (metrics.space_4, metrics.space_4),
        };
        let last = self.items.len().saturating_sub(1);
        let small = theme.font_size(metrics.font_sm, window);
        let items = self.items.into_iter().enumerate().map(|(index, item)| {
            let (weight, term_color) = if item.total {
                (FONT_WEIGHT_SEMIBOLD, palette.text_strong)
            } else {
                (FONT_WEIGHT_MEDIUM, palette.text_muted)
            };
            let name = match &item.detail {
                Some(detail) => format!("{} {detail}", item.term).into(),
                None => item.term.clone(),
            };
            let term = div()
                .id("term")
                .role(Role::Term)
                .aria_label(name)
                .flex()
                .flex_wrap()
                .items_baseline()
                .min_w_0()
                .gap_x(length(metrics.space_3))
                .text_size(small)
                .font_weight(FontWeight(weight))
                .text_color(color(term_color))
                .when(side && !self.align_end, |this| {
                    this.w(length(term_width)).flex_none()
                })
                .child(item.term)
                .when_some(item.detail, |this, detail| {
                    this.child(
                        div()
                            .font_weight(FontWeight(FONT_WEIGHT_NORMAL))
                            .child(detail),
                    )
                });
            let values = div()
                .min_w_0()
                .when(side && !self.align_end, |this| this.flex_1())
                .when(self.align_end, |this| {
                    this.ml_auto().text_align(TextAlign::Right)
                })
                .text_color(color(palette.text_strong))
                .when(item.total, |this| {
                    this.font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                })
                .children(item.values.into_iter().enumerate().map(|(index, value)| {
                    let value = line(("value", index), div(), value).role(Role::Definition);
                    if side {
                        on_baseline(value.into_any_element())
                    } else {
                        value.into_any_element()
                    }
                }));
            div()
                .id(("item", index))
                .min_w_0()
                .when(side, |this| {
                    this.flex().items_baseline().gap_x(length(metrics.space_4))
                })
                .when(self.divided, |this| {
                    this.when(index > 0, |this| {
                        this.pt(length(metrics.space_3))
                            .border_t_1()
                            .border_color(color(palette.border))
                    })
                    .when(index < last, |this| this.pb(length(metrics.space_3)))
                })
                .child(term)
                .child(values)
        });
        let columns = |width: f32| match self.min_column_width {
            Some(least) if !self.divided => ((width + column_gap) / (least + column_gap)) as u16,
            _ => 1,
        };
        let count = u16::try_from(last + 1).unwrap_or(u16::MAX);
        with_width(&self.id, window, cx, |width| {
            div()
                .grid()
                .w_full()
                .grid_cols(columns(width).min(count).max(1))
                .gap_x(length(column_gap))
                .gap_y(length(row_gap))
        })
        .id(self.id)
        .role(Role::DescriptionList)
        .children(items)
    }
}
