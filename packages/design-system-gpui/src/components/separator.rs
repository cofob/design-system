use gpui::{
    App, Axis, ElementId, InteractiveElement as _, IntoElement, RenderOnce, Role,
    StatefulInteractiveElement as _, Styled as _, Window, accesskit::Orientation, div,
    prelude::FluentBuilder as _, px,
};

use crate::theme::{Theme, color, length};

/// A line between groups of content.
#[derive(IntoElement)]
pub struct Separator {
    id: ElementId,
    axis: Axis,
    decorative: bool,
}

impl Separator {
    #[track_caller]
    pub fn horizontal() -> Self {
        Self::new(Axis::Horizontal, std::panic::Location::caller())
    }

    #[track_caller]
    pub fn vertical() -> Self {
        Self::new(Axis::Vertical, std::panic::Location::caller())
    }

    fn new(axis: Axis, location: &'static std::panic::Location<'static>) -> Self {
        Self {
            id: ElementId::CodeLocation(*location),
            axis,
            decorative: false,
        }
    }

    /// The default is the place in the source code. Set it for lines that you make in a loop.
    pub fn id(mut self, id: impl Into<ElementId>) -> Self {
        self.id = id.into();
        self
    }

    /// Hides the line from screen readers.
    pub fn decorative(mut self, decorative: bool) -> Self {
        self.decorative = decorative;
        self
    }
}

impl RenderOnce for Separator {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let horizontal = self.axis == Axis::Horizontal;
        div()
            .id(self.id)
            .flex_none()
            .bg(color(theme.palette.border))
            .map(|this| {
                if horizontal {
                    this.w_full().h(px(1.))
                } else {
                    this.w(px(1.)).h(length(theme.metrics.icon_6)).self_center()
                }
            })
            .when(!self.decorative, |this| {
                this.role(Role::Splitter).aria_orientation(if horizontal {
                    Orientation::Horizontal
                } else {
                    Orientation::Vertical
                })
            })
    }
}
