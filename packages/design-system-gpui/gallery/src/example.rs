use cofob_design_system::{Theme, color, length};
use gpui::{App, FontWeight, IntoElement, ParentElement as _, Styled as _, Window, div};

/// A titled example. The box has the same look as on the documentation site.
pub fn example(
    title: &'static str,
    content: impl IntoElement,
    window: &Window,
    cx: &App,
) -> impl IntoElement {
    let theme = Theme::current(window, cx);
    div()
        .flex()
        .flex_col()
        .gap(length(theme.metrics.space_3))
        .child(
            div()
                .font_weight(FontWeight::BOLD)
                .text_color(color(theme.palette.text_strong))
                .child(title),
        )
        .child(
            div()
                .flex()
                .justify_center()
                .p(length(theme.metrics.space_6))
                .border_1()
                .border_color(color(theme.palette.border))
                .rounded(length(theme.metrics.radius_lg))
                .child(content),
        )
}

/// Children in a row.
pub fn row(gap: f32) -> gpui::Div {
    div()
        .flex()
        .flex_wrap()
        .items_center()
        .justify_center()
        .gap(length(gap))
}

/// Children in a column with the width of a form.
pub fn column(gap: f32) -> gpui::Div {
    div().flex().flex_col().w(length(320.)).gap(length(gap))
}
