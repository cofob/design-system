use std::rc::Rc;

use gpui::{
    App, ElementId, Global, Hsla, ImageSource, InteractiveElement as _, IntoElement,
    ParentElement as _, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, Window, div, prelude::FluentBuilder as _, px,
};

use crate::{
    components::{
        inline_emoji::emoji_box,
        picture::{Picture, load},
        switch::Switch,
        text_flow::TextPart,
    },
    theme::{ROOT_FONT_SIZE, Size, Theme, length},
};

/// Whether a sticker moves.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum StickerPlayback {
    /// It moves, unless the person turned off animated stickers or the motion of the system.
    #[default]
    Auto,
    /// Only the first frame.
    Static,
}

/// The pictures of an animated sticker.
#[derive(Clone)]
pub struct AnimatedStickerModel {
    animation: ImageSource,
    first_frame: Option<ImageSource>,
}

impl AnimatedStickerModel {
    /// The animation is a WebP or a GIF. gpui cannot show WebM and TGS.
    pub fn new(animation: impl Into<ImageSource>) -> Self {
        Self {
            animation: animation.into(),
            first_frame: None,
        }
    }

    /// Shown while the animation loads and when it does not play.
    pub fn first_frame(mut self, image: impl Into<ImageSource>) -> Self {
        self.first_frame = Some(image.into());
        self
    }
}

struct AnimatedStickers(bool);

impl Global for AnimatedStickers {}

/// Whether the person wants animated stickers.
pub fn animated_stickers(cx: &App) -> bool {
    cx.try_global::<AnimatedStickers>()
        .is_none_or(|enabled| enabled.0)
}

/// Starts or stops all animated stickers and emoji. The application saves the value.
pub fn set_animated_stickers(enabled: bool, cx: &mut App) {
    if animated_stickers(cx) != enabled {
        cx.set_global(AnimatedStickers(enabled));
        cx.refresh_windows();
    }
}

fn player(
    model: AnimatedStickerModel,
    playback: StickerPlayback,
    color: Option<Hsla>,
    window: &mut Window,
    cx: &mut App,
) -> Picture {
    let playing = playback == StickerPlayback::Auto && animated_stickers(cx) && !cx.reduce_motion();
    let source = match model.first_frame {
        Some(first_frame) if !playing || load(&model.animation, window, cx).is_none() => {
            first_frame
        }
        _ => model.animation,
    };
    Picture {
        id: "picture".into(),
        source,
        color,
        playing,
    }
}

/// A large animated image.
#[derive(IntoElement)]
pub struct AnimatedSticker {
    id: ElementId,
    sticker: AnimatedStickerModel,
    alt: SharedString,
    playback: StickerPlayback,
}

impl AnimatedSticker {
    /// `alt` describes the sticker for screen readers. An empty text hides it from them.
    #[track_caller]
    pub fn new(sticker: AnimatedStickerModel, alt: impl Into<SharedString>) -> Self {
        Self {
            id: ElementId::CodeLocation(*std::panic::Location::caller()),
            sticker,
            alt: alt.into(),
            playback: StickerPlayback::default(),
        }
    }

    /// The default is the place in the source code. Set it for stickers that you make in a loop.
    pub fn id(mut self, id: impl Into<ElementId>) -> Self {
        self.id = id.into();
        self
    }

    pub fn playback(mut self, playback: StickerPlayback) -> Self {
        self.playback = playback;
        self
    }
}

/// The side of a sticker. It grows with the window.
pub(crate) fn sticker_side(theme: &Theme, window: &Window) -> f32 {
    let width = window.viewport_size().width / window.rem_size() * ROOT_FONT_SIZE;
    (width * 0.32).clamp(128., 160.) * theme.metrics.density_scale
}

impl RenderOnce for AnimatedSticker {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let side = sticker_side(&theme, window);
        div()
            .id(self.id)
            .when(!self.alt.is_empty(), |this| {
                this.role(Role::Image).aria_label(self.alt)
            })
            .w(length(side))
            .max_w_full()
            .min_w(px(0.))
            .aspect_ratio(1.)
            .child(player(self.sticker, self.playback, None, window, cx))
    }
}

/// An animated image in a line of text. Its size follows the text.
#[derive(IntoElement)]
pub struct AnimatedEmoji {
    id: ElementId,
    emoji: AnimatedStickerModel,
    alt: SharedString,
    playback: StickerPlayback,
    size: Option<f32>,
    repaint: bool,
}

impl AnimatedEmoji {
    /// `alt` describes the emoji for screen readers. An empty text hides it from them.
    #[track_caller]
    pub fn new(emoji: AnimatedStickerModel, alt: impl Into<SharedString>) -> Self {
        Self {
            id: ElementId::CodeLocation(*std::panic::Location::caller()),
            emoji,
            alt: alt.into(),
            playback: StickerPlayback::default(),
            size: None,
            repaint: false,
        }
    }

    /// The default is the place in the source code. Set it for emoji that you make in a loop.
    pub fn id(mut self, id: impl Into<ElementId>) -> Self {
        self.id = id.into();
        self
    }

    pub fn playback(mut self, playback: StickerPlayback) -> Self {
        self.playback = playback;
        self
    }

    /// The width and the height in pixels at a zoom of 1. The default is 1.25 times the size of the text.
    pub fn size(mut self, size: f32) -> Self {
        self.size = Some(size);
        self
    }

    /// Draws the emoji in the text color. Use it for emoji with one color.
    pub fn repaint(mut self, repaint: bool) -> Self {
        self.repaint = repaint;
        self
    }
}

impl From<AnimatedEmoji> for TextPart {
    fn from(emoji: AnimatedEmoji) -> Self {
        Self::element(emoji.alt.clone(), emoji)
    }
}

impl RenderOnce for AnimatedEmoji {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let color = self.repaint.then(|| window.text_style().color);
        let content = player(self.emoji, self.playback, color, window, cx);
        emoji_box(self.id, self.alt, self.size, window, content)
    }
}

type EnabledHandler = Rc<dyn Fn(bool, &mut Window, &mut App)>;

/// Switch that starts or stops all animated stickers and emoji.
#[derive(IntoElement)]
pub struct AnimatedStickerToggle {
    id: ElementId,
    label: SharedString,
    description: Option<SharedString>,
    size: Size,
    enabled: Option<bool>,
    on_enabled_change: Option<EnabledHandler>,
}

impl AnimatedStickerToggle {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            label: "Animated stickers".into(),
            description: None,
            size: Size::default(),
            enabled: None,
            on_enabled_change: None,
        }
    }

    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = label.into();
        self
    }

    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.description = Some(description.into());
        self
    }

    pub fn size(mut self, size: Size) -> Self {
        self.size = size;
        self
    }

    /// Without this value, the switch changes [`set_animated_stickers`].
    pub fn enabled(mut self, enabled: bool) -> Self {
        self.enabled = Some(enabled);
        self
    }

    pub fn on_enabled_change(
        mut self,
        handler: impl Fn(bool, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_enabled_change = Some(Rc::new(handler));
        self
    }
}

impl RenderOnce for AnimatedStickerToggle {
    fn render(self, _: &mut Window, cx: &mut App) -> impl IntoElement {
        let controlled = self.enabled.is_some();
        if let Some(enabled) = self.enabled
            && enabled != animated_stickers(cx)
        {
            cx.defer(move |cx| set_animated_stickers(enabled, cx));
        }
        let on_enabled_change = self.on_enabled_change;
        Switch::new(self.id, self.label)
            .size(self.size)
            .checked(self.enabled.unwrap_or_else(|| animated_stickers(cx)))
            .when_some(self.description, Switch::description)
            .on_checked_change(move |enabled, window, cx| {
                if !controlled {
                    set_animated_stickers(enabled, cx);
                }
                if let Some(on_enabled_change) = &on_enabled_change {
                    on_enabled_change(enabled, window, cx);
                }
            })
    }
}
