use gpui::{
    App, ElementId, FontWeight, InteractiveElement as _, IntoElement, ParentElement as _,
    RenderOnce, Role, SharedString, StatefulInteractiveElement as _, Styled as _, Window, div,
    prelude::FluentBuilder as _, px, relative,
};

use crate::{
    components::text_flow::{TextPart, raise},
    shortcut, sign_fonts,
    theme::{Theme, color, length},
    tokens::{FONT_WEIGHT_NORMAL, FONT_WEIGHT_SEMIBOLD},
};

/// Keys that a person presses.
#[derive(IntoElement)]
pub struct Kbd {
    id: ElementId,
    keys: Vec<SharedString>,
    separator: SharedString,
    label: Option<SharedString>,
}

impl Kbd {
    /// One key.
    #[track_caller]
    pub fn new(key: impl Into<SharedString>) -> Self {
        Self::keys([key])
    }

    /// Keys that a person presses together.
    #[track_caller]
    pub fn keys<K: Into<SharedString>>(keys: impl IntoIterator<Item = K>) -> Self {
        Self {
            id: ElementId::CodeLocation(*std::panic::Location::caller()),
            keys: keys.into_iter().map(Into::into).collect(),
            separator: "+".into(),
            label: None,
        }
    }

    /// The keys of a shortcut such as `mod+shift+d` with the names of the platform.
    #[track_caller]
    pub fn shortcut(shortcut: &str) -> Self {
        let keys = shortcut::keys(shortcut);
        let kbd = Self::keys(keys.names);
        if keys.sequence {
            kbd.separator("then")
        } else {
            kbd
        }
    }

    /// The default is the place in the source code. Set it for keys that you make in a loop.
    pub fn id(mut self, id: impl Into<ElementId>) -> Self {
        self.id = id.into();
        self
    }

    /// The text between the keys. The default is a plus sign. Use "then" for keys that follow each other.
    pub fn separator(mut self, separator: impl Into<SharedString>) -> Self {
        self.separator = separator.into();
        self
    }

    /// The text for screen readers. The default is made from the keys.
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = Some(label.into());
        self
    }

    fn name(&self) -> SharedString {
        self.label.clone().unwrap_or_else(|| {
            let keys = self.keys.iter().map(AsRef::as_ref);
            shortcut::spoken(keys, &self.separator).into()
        })
    }
}

impl From<Kbd> for TextPart {
    fn from(kbd: Kbd) -> Self {
        Self::element(kbd.name(), kbd)
    }
}

impl RenderOnce for Kbd {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let palette = theme.palette;
        let rem = window.rem_size();
        let outer = window.text_style().font_size.to_pixels(rem);
        let size = (outer * 0.8125).max(length(11.).to_pixels(rem));
        let name = self.name();
        let raise = raise(size, 1.35, window);
        let separator = self.separator;
        div()
            .id(self.id)
            .role(Role::Label)
            .aria_value(name)
            .relative()
            .top(-raise)
            .flex()
            .flex_none()
            .flex_wrap()
            .items_center()
            .gap(size * 0.25)
            .text_size(size)
            .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
            .line_height(relative(1.35))
            .map(sign_fonts)
            .children(self.keys.into_iter().enumerate().flat_map(|(index, key)| {
                let separator = (index > 0).then(|| {
                    div()
                        .text_color(color(palette.text_muted))
                        .font_weight(FontWeight(FONT_WEIGHT_NORMAL))
                        .child(separator.clone())
                });
                let key = div()
                    .flex()
                    .justify_center()
                    .min_w(size * 1.75)
                    .px(size * 0.4)
                    .py(size * 0.125)
                    .border_1()
                    .border_b(px(2.))
                    .border_color(color(palette.border_strong))
                    .rounded(length(theme.metrics.radius_xs))
                    .bg(color(palette.surface_raised))
                    .text_color(color(palette.text_strong))
                    .whitespace_nowrap()
                    .child(key);
                separator.into_iter().chain([key])
            }))
    }
}
