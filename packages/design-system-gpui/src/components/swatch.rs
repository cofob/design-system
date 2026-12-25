use gpui::{
    App, ElementId, Hsla, IntoElement, ParentElement as _, RenderOnce, SharedString, Styled as _,
    Window, div,
};

use crate::{
    components::text_flow::TextPart,
    theme::{Theme, color, length},
};

/// A small sample of one or more colors before their name.
#[derive(IntoElement)]
pub struct Swatch {
    id: ElementId,
    colors: Vec<Hsla>,
    label: SharedString,
}

impl Swatch {
    #[track_caller]
    pub fn new<C: Into<Hsla>>(
        colors: impl IntoIterator<Item = C>,
        label: impl Into<SharedString>,
    ) -> Self {
        Self {
            id: ElementId::CodeLocation(*std::panic::Location::caller()),
            colors: colors.into_iter().map(Into::into).collect(),
            label: label.into(),
        }
    }

    /// The default is the place in the source code. Set it for samples that you make in a loop.
    pub fn id(mut self, id: impl Into<ElementId>) -> Self {
        self.id = id.into();
        self
    }
}

impl From<Swatch> for TextPart {
    fn from(swatch: Swatch) -> Self {
        Self::element(swatch.label.clone(), swatch)
    }
}

impl RenderOnce for Swatch {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let size = length(14. * metrics.density_scale);
        let last = self.colors.len().saturating_sub(1);
        let samples = self.colors.into_iter().enumerate().map(|(index, sample)| {
            // gpui clips children to a rectangle, so the ends are round themselves.
            let radius = |end: bool| if end { size / 2. } else { gpui::rems(0.) };
            div()
                .size(size)
                .rounded_l(radius(index == 0))
                .rounded_r(radius(index == last))
                .bg(sample)
        });
        div()
            .flex()
            .items_center()
            .min_w_0()
            .gap(length(metrics.space_2))
            .child(
                div()
                    .flex()
                    .flex_none()
                    .border_1()
                    .border_color(color(palette.border_strong))
                    .rounded_full()
                    .children(samples),
            )
            .child(gpui::Text::new(self.id, self.label))
    }
}
