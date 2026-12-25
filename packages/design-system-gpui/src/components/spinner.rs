use std::time::Duration;

use gpui::{
    Animation, AnimationExt as _, App, ElementId, Hsla, IntoElement, Rems, Styled as _,
    Transformation, Window, percentage, svg,
};

/// Three quarters of a circle that turns. With reduced motion it does not turn.
pub(crate) fn spinner(
    id: impl Into<ElementId>,
    size: Rems,
    color: Hsla,
    window: &Window,
    _: &App,
) -> impl IntoElement {
    // The line is 2 pixels wide at each size.
    let pixels = f32::from(size.to_pixels(window.rem_size()));
    let zoom = f32::from(window.rem_size()) / crate::theme::ROOT_FONT_SIZE;
    let line = 24. * 2. * zoom / pixels;
    let radius = 12. - line / 2.;
    let edge = radius * std::f32::consts::FRAC_1_SQRT_2;
    let (start, end) = (12. - edge, 12. + edge);
    let data = format!(
        r#"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="{line}"><path d="M{end} {start}A{radius} {radius} 0 1 0 {end} {end}"/></svg>"#
    );
    svg()
        .data(data.as_bytes())
        .size(size)
        .flex_none()
        .text_color(color)
        .with_animation(
            id,
            Animation::new(Duration::from_millis(700)).repeat(),
            |svg, delta| svg.with_transformation(Transformation::rotate(percentage(delta))),
        )
}
