use std::time::Duration;

use gpui::{
    Animation, AnimationExt as _, App, ElementId, Hsla, InteractiveElement as _, IntoElement,
    ParentElement as _, Rems, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, Transformation, Window, div, percentage, prelude::FluentBuilder as _, svg,
};

use crate::theme::{ROOT_FONT_SIZE, Size, Theme, color, length};

/// Shows that something loads.
#[derive(IntoElement)]
pub struct Spinner {
    id: ElementId,
    label: SharedString,
    size: Size,
    decorative: bool,
}

impl Spinner {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            label: "Loading".into(),
            size: Size::default(),
            decorative: false,
        }
    }

    /// The text for screen readers. The default is "Loading".
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = label.into();
        self
    }

    pub fn size(mut self, size: Size) -> Self {
        self.size = size;
        self
    }

    /// Hides the spinner from screen readers. Use it next to a visible text.
    pub fn decorative(mut self, decorative: bool) -> Self {
        self.decorative = decorative;
        self
    }
}

impl RenderOnce for Spinner {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (size, line) = match self.size {
            Size::Sm => (theme.metrics.icon_4, 2.),
            Size::Md => (theme.metrics.icon_5, 2.),
            Size::Lg => (theme.metrics.icon_8, 3.),
        };
        div()
            .id(self.id)
            .relative()
            .flex_none()
            .size(length(size))
            .when(!self.decorative, |this| {
                this.role(Role::Status).aria_label(self.label)
            })
            .child(
                div()
                    .absolute()
                    .inset_0()
                    .border(length(line).to_pixels(window.rem_size()))
                    .border_color(color(theme.palette.border))
                    .rounded_full(),
            )
            .child(div().absolute().inset_0().child(arc(
                "arc",
                length(size),
                line,
                0.25,
                color(theme.palette.accent),
            )))
    }
}

/// The spinner of a button.
pub(crate) fn spinner(id: impl Into<ElementId>, size: Rems, color: Hsla) -> impl IntoElement {
    arc(id, size, 2., 0.75, color)
}

/// A part of a circle that turns. With reduced motion it does not turn.
fn arc(
    id: impl Into<ElementId>,
    size: Rems,
    line: f32,
    part: f32,
    color: Hsla,
) -> impl IntoElement {
    let line = 24. * line / (size.0 * ROOT_FONT_SIZE);
    let radius = 12. - line / 2.;
    // The middle of the part or of its gap is at the top or at the right, like the border of a box on the web.
    let start = if part < 0.5 { -135_f32 } else { 45. };
    let point = |degrees: f32| {
        let angle = degrees.to_radians();
        (12. + radius * angle.cos(), 12. + radius * angle.sin())
    };
    let ((x1, y1), (x2, y2)) = (point(start), point(start + 360. * part));
    let large = i32::from(part > 0.5);
    let data = format!(
        r#"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="{line}"><path d="M{x1} {y1}A{radius} {radius} 0 {large} 1 {x2} {y2}"/></svg>"#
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
