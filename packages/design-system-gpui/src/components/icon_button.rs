use gpui::{
    AnyElement, App, ClickEvent, ElementId, InteractiveElement as _, IntoElement,
    ParentElement as _, RenderOnce, SharedString, Styled as _, Window, div,
};

use crate::{
    Button, ButtonVariant, Icon,
    components::{
        button::Look,
        corner_badge::CornerBadge,
        tone::Tone,
        tooltip::{Side, TooltipText, tooltip},
        trigger::Opens,
    },
    scope,
    theme::{Size, Theme},
};

/// The size of an [`IconButton`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum IconButtonSize {
    Xs,
    Sm,
    #[default]
    Md,
    Lg,
}

/// Button that shows only an icon.
#[derive(IntoElement)]
pub struct IconButton {
    id: ElementId,
    label: SharedString,
    icon: Option<Icon>,
    text: Option<AnyElement>,
    variant: ButtonVariant,
    tone: Tone,
    size: IconButtonSize,
    badge: CornerBadge,
    badge_label: Option<SharedString>,
    tooltip: Side,
    shortcut: Option<SharedString>,
    disabled: bool,
    build: Button,
}

impl IconButton {
    /// The label is the name for screen readers and the text of the tooltip.
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        let (id, label) = (id.into(), label.into());
        Self {
            build: Button::new(id.clone(), label.clone()),
            id,
            label,
            icon: None,
            text: None,
            variant: ButtonVariant::Secondary,
            tone: Tone::default(),
            size: IconButtonSize::default(),
            badge: CornerBadge::None,
            badge_label: None,
            tooltip: Side::default(),
            shortcut: None,
            disabled: false,
        }
    }

    pub(crate) fn name(&self) -> SharedString {
        self.label.clone()
    }

    pub(crate) fn look(&mut self) -> &mut Look {
        &mut self.build.look
    }

    pub(crate) fn opens(mut self, opens: Opens) -> Self {
        self.build = self.build.opens(opens);
        self
    }

    pub fn icon(mut self, icon: Icon) -> Self {
        self.icon = Some(icon);
        self
    }

    /// Content in place of an icon, for example one letter.
    pub fn content(mut self, content: impl IntoElement) -> Self {
        self.text = Some(content.into_any_element());
        self
    }

    /// The default is [`ButtonVariant::Secondary`].
    pub fn variant(mut self, variant: ButtonVariant) -> Self {
        self.variant = variant;
        self
    }

    pub fn tone(mut self, tone: Tone) -> Self {
        self.tone = tone;
        self
    }

    pub fn size(mut self, size: IconButtonSize) -> Self {
        self.size = size;
        self
    }

    /// A count, or `true` for a dot. Zero shows nothing.
    pub fn badge(mut self, badge: impl Into<CornerBadge>) -> Self {
        self.badge = badge.into();
        self
    }

    /// The text of the badge for screen readers.
    pub fn badge_label(mut self, label: impl Into<SharedString>) -> Self {
        self.badge_label = Some(label.into());
        self
    }

    /// The side of the tooltip. The default is [`Side::Top`].
    pub fn tooltip(mut self, side: Side) -> Self {
        self.tooltip = side;
        self
    }

    /// Text of the shortcut in the tooltip, such as `mod+d`. Bind the key in the application.
    pub fn shortcut(mut self, shortcut: impl Into<SharedString>) -> Self {
        self.shortcut = Some(shortcut.into());
        self
    }

    /// Opens this address and has the role of a link.
    pub fn href(mut self, href: impl Into<SharedString>) -> Self {
        self.build = self.build.href(href);
        self
    }

    /// Tells screen readers that the button turns something on and off.
    pub fn pressed(mut self, pressed: bool) -> Self {
        self.build = self.build.pressed(pressed);
        self
    }

    /// Shows a spinner and ignores clicks.
    pub fn loading(mut self, loading: bool) -> Self {
        self.build = self.build.loading(loading);
        self
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    pub fn on_click(
        mut self,
        handler: impl Fn(&ClickEvent, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.build = self.build.on_click(handler);
        self
    }
}

impl RenderOnce for IconButton {
    fn render(mut self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        self.disabled |= scope::values().disabled;
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let (side, radius, icon_size, size) = match self.size {
            IconButtonSize::Xs => (
                metrics.control_height_xs,
                metrics.radius_sm,
                metrics.icon_3_5,
                Size::Sm,
            ),
            IconButtonSize::Sm => (
                metrics.control_height_sm,
                metrics.radius_md,
                metrics.icon_4,
                Size::Sm,
            ),
            IconButtonSize::Md => (
                metrics.control_height_md,
                metrics.radius_md,
                metrics.icon_5,
                Size::Md,
            ),
            IconButtonSize::Lg => (
                metrics.control_height_lg,
                metrics.radius_md,
                metrics.icon_6,
                Size::Lg,
            ),
        };
        let variant = match (self.variant, self.tone) {
            (ButtonVariant::Primary, Tone::Danger) => ButtonVariant::Danger,
            (variant, _) => variant,
        };
        let filled = matches!(variant, ButtonVariant::Primary | ButtonVariant::Danger);
        let name = self.badge.name(&self.label, self.badge_label.as_ref());
        let mut button = self
            .build
            .variant(variant)
            .size(size)
            .disabled(self.disabled)
            .accessibility_label(name);
        button.look.square = Some((side, radius));
        let own_focus = button.look.focus.clone();
        if !filled && self.tone != Tone::Neutral {
            button.look.text = Some(self.tone.colors(palette).text);
        }
        if let Some(icon) = self.icon {
            button = button.start_icon(icon.size(icon_size));
        }
        if let Some(text) = self.text {
            button = button.end_icon(text);
        }
        let focus = own_focus.unwrap_or_else(|| {
            window
                .use_keyed_state((self.id.clone(), "focus"), cx, |_, cx| cx.focus_handle())
                .read(cx)
                .clone()
        });
        let focused = crate::focus_ring::focus_visible(&focus, window);
        let button = if self.disabled {
            button.into_any_element()
        } else {
            tooltip(
                &self.id,
                button,
                TooltipText {
                    text: self.label,
                    shortcut: self.shortcut,
                    side: self.tooltip,
                    delay: None,
                },
                focused,
                window,
                cx,
            )
        };
        div()
            .id((self.id, "badge"))
            .flex_none()
            .relative()
            .child(button)
            .children(self.badge.render((8., 4.), &theme))
    }
}
