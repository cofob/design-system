use std::time::Duration;

use gpui::{
    Animation, AnimationExt as _, App, ElementId, IntoElement, ParentElement as _, RenderOnce,
    SharedString, Styled as _, Window, div, prelude::FluentBuilder as _,
};

use crate::{
    components::{text_flow::TextPart, tone::Tone},
    theme::{Theme, color},
};

/// A colored dot before the text of a state.
#[derive(IntoElement)]
pub struct StatusIndicator {
    id: ElementId,
    label: SharedString,
    tone: Tone,
    animated: bool,
}

impl StatusIndicator {
    #[track_caller]
    pub fn new(label: impl Into<SharedString>) -> Self {
        Self {
            id: ElementId::CodeLocation(*std::panic::Location::caller()),
            label: label.into(),
            tone: Tone::default(),
            animated: false,
        }
    }

    /// The default is the place in the source code. Set it for states that you make in a loop.
    pub fn id(mut self, id: impl Into<ElementId>) -> Self {
        self.id = id.into();
        self
    }

    pub fn tone(mut self, tone: Tone) -> Self {
        self.tone = tone;
        self
    }

    /// Shows a slow pulse around the dot.
    pub fn animated(mut self, animated: bool) -> Self {
        self.animated = animated;
        self
    }
}

impl From<StatusIndicator> for TextPart {
    fn from(status: StatusIndicator) -> Self {
        Self::element(status.label.clone(), status)
    }
}

impl RenderOnce for StatusIndicator {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let palette = Theme::current(window, cx).palette;
        let dot = match self.tone {
            Tone::Neutral => color(palette.text_subtle),
            tone => tone.colors(palette).text,
        };
        let style = window.text_style();
        let rem = window.rem_size();
        let font_size = style.font_size.to_pixels(rem);
        let size = font_size * 0.625;
        let top = (style.line_height.to_pixels(style.font_size, rem) - size) / 2.;
        let pulse = self.animated && !cx.reduce_motion();
        div()
            .relative()
            .flex_none()
            .max_w_full()
            .pl(font_size * 1.125)
            .text_color(color(palette.text))
            .when(pulse, |this| {
                this.child(div().absolute().with_animation(
                    (self.id.clone(), "pulse"),
                    Animation::new(Duration::from_millis(2400)).repeat(),
                    move |this, time| {
                        let amount = (time / 0.7).min(1.);
                        let amount = 1. - (1. - amount) * (1. - amount);
                        let grown = size * (1. + 1.2 * amount);
                        this.size(grown)
                            .left((size - grown) / 2.)
                            .top(top + (size - grown) / 2.)
                            .rounded_full()
                            .bg(dot.opacity(0.5 * (1. - amount)))
                    },
                ))
            })
            .child(
                div()
                    .absolute()
                    .left_0()
                    .top(top)
                    .size(size)
                    .rounded_full()
                    .bg(dot),
            )
            .child(gpui::Text::new(self.id, self.label))
    }
}
