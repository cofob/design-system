use std::{path::PathBuf, rc::Rc};

use gpui::{
    App, ClickEvent, ElementId, ImageSource, InteractiveElement as _, IntoElement, ObjectFit,
    ParentElement as _, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, StyledImage as _, Window, div, img, prelude::FluentBuilder as _, px, relative,
    svg,
};

use crate::{
    components::{
        link_item::Follow,
        modal::keyed_focus,
        text_flow::{TextPart, line},
    },
    focus_ring::focus_visible,
    icons, scope,
    theme::{Theme, color, length},
};

/// The area around a video, which is black in both themes.
const CANVAS: u32 = 0x09090BFF;

/// Where the video of a [`VideoPlayer`] is.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum VideoSource {
    /// The system opens the address, usually in the browser.
    Url(SharedString),
    /// The system opens the file in the player of the person.
    File(PathBuf),
}

impl From<&'static str> for VideoSource {
    fn from(url: &'static str) -> Self {
        Self::Url(url.into())
    }
}

impl From<String> for VideoSource {
    fn from(url: String) -> Self {
        Self::Url(url.into())
    }
}

impl From<SharedString> for VideoSource {
    fn from(url: SharedString) -> Self {
        Self::Url(url)
    }
}

impl From<PathBuf> for VideoSource {
    fn from(path: PathBuf) -> Self {
        Self::File(path)
    }
}

/// The poster of a video with a button that opens it in the player of the system. gpui shows no video.
#[derive(IntoElement)]
pub struct VideoPlayer {
    id: ElementId,
    source: VideoSource,
    label: SharedString,
    poster: Option<ImageSource>,
    caption: Option<TextPart>,
    aspect_ratio: f32,
    play_label: SharedString,
    disabled: bool,
    on_play: Option<Follow>,
}

impl VideoPlayer {
    /// The label describes the video for screen readers.
    pub fn new(
        id: impl Into<ElementId>,
        source: impl Into<VideoSource>,
        label: impl Into<SharedString>,
    ) -> Self {
        Self {
            id: id.into(),
            source: source.into(),
            label: label.into(),
            poster: None,
            caption: None,
            aspect_ratio: 16. / 9.,
            play_label: "Play video".into(),
            disabled: false,
            on_play: None,
        }
    }

    /// The picture before the video.
    pub fn poster(mut self, image: impl Into<ImageSource>) -> Self {
        self.poster = Some(image.into());
        self
    }

    /// Text below the video.
    pub fn caption(mut self, caption: impl Into<TextPart>) -> Self {
        self.caption = Some(caption.into());
        self
    }

    /// The width divided by the height. The default is 16 / 9.
    pub fn aspect_ratio(mut self, ratio: f32) -> Self {
        self.aspect_ratio = ratio;
        self
    }

    /// The accessible name of the button. The default is "Play video".
    pub fn play_label(mut self, label: impl Into<SharedString>) -> Self {
        self.play_label = label.into();
        self
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    /// Runs in place of the player of the system.
    pub fn on_play(
        mut self,
        handler: impl Fn(&ClickEvent, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_play = Some(Rc::new(handler));
        self
    }
}

impl RenderOnce for VideoPlayer {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let disabled = self.disabled || scope::values().disabled;
        let radius = metrics.radius_lg - 1.;
        let focus = keyed_focus(&self.id, "focus", window, cx).tab_stop(true);
        let ring = !disabled && focus_visible(&focus, window);
        let hovered = window.use_keyed_state((self.id.clone(), "hovered"), cx, |_, _| false);
        let accent = !disabled && *hovered.read(cx);
        let (width, height) = (
            length(52. * metrics.density_scale),
            length(60. * metrics.density_scale),
        );
        let triangle = |fill| {
            svg()
                .data(icons::VIDEO.as_bytes())
                .absolute()
                .w(width)
                .h(height)
                .text_color(fill)
        };
        let (source, on_play) = (self.source, self.on_play);
        let start = div()
            .id("play")
            .role(Role::Button)
            .aria_label(self.play_label)
            .absolute()
            .inset_0()
            .flex()
            .items_center()
            .justify_center()
            .rounded(length(radius))
            .map(|this| {
                if disabled {
                    return this
                        .cursor_not_allowed()
                        .a11y_synthetic_children(|node| node.parent_node().set_disabled());
                }
                this.track_focus(&focus)
                    .cursor_pointer()
                    .on_hover(move |over, _, cx| {
                        hovered.update(cx, |hovered, cx| {
                            *hovered = *over;
                            cx.notify();
                        });
                    })
                    .on_click(move |event, window, cx| match (&on_play, &source) {
                        (Some(on_play), _) => on_play(event, window, cx),
                        (None, VideoSource::Url(url)) => cx.open_url(url),
                        (None, VideoSource::File(path)) => cx.open_with_system(path),
                    })
            })
            .child(
                div()
                    .relative()
                    .w(width)
                    .h(height)
                    // A dark edge, so that the triangle is visible on a light picture.
                    .child(triangle(gpui::black().opacity(0.5)).top(px(2.)))
                    .child(triangle(if accent {
                        color(palette.accent)
                    } else {
                        gpui::white()
                    })),
            )
            .when(ring, |this| {
                this.border(px(metrics.focus_width))
                    .border_color(color(palette.focus))
            });
        let frame = div()
            .relative()
            .w_full()
            .aspect_ratio(self.aspect_ratio)
            .border_1()
            .border_color(color(palette.border))
            .rounded(length(metrics.radius_lg))
            .bg(color(CANVAS))
            .children(self.poster.map(|poster| {
                img(poster)
                    .absolute()
                    .inset_0()
                    .size_full()
                    .rounded(length(radius))
                    .object_fit(ObjectFit::Contain)
            }))
            .child(start);
        let caption = self.caption.map(|caption| {
            let text = div()
                .text_color(color(palette.text_muted))
                .text_size(theme.font_size(metrics.font_sm, window))
                .line_height(relative(metrics.line_height_normal));
            line("caption", text, caption)
        });
        div()
            .id(self.id)
            .role(Role::Figure)
            .aria_label(self.label)
            .flex()
            .flex_col()
            .w_full()
            .min_w_0()
            .gap(length(metrics.space_2))
            .child(frame)
            .children(caption)
    }
}
