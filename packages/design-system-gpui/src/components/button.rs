use gpui::{
    AnyElement, App, BoxShadow, ClickEvent, CursorStyle, ElementId, InteractiveElement as _,
    IntoElement, ParentElement as _, RenderOnce, Role, SharedString,
    StatefulInteractiveElement as _, Styled as _, Window, point, prelude::FluentBuilder as _, px,
    transparent_black,
};
use gpui_kit::base;

use crate::{
    components::spinner::spinner,
    focus_ring::{focus_ring, focus_visible},
    theme::{Density, Size, Theme, color, length, mix},
    theme_provider::scoped,
    tokens::FONT_WEIGHT_SEMIBOLD,
};

/// The meaning of a button.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum ButtonVariant {
    #[default]
    Primary,
    Secondary,
    Ghost,
    Danger,
}

type ClickHandler = Box<dyn Fn(&ClickEvent, &mut Window, &mut App)>;

/// Button for an action.
#[derive(IntoElement)]
pub struct Button {
    id: ElementId,
    label: SharedString,
    accessibility_label: Option<SharedString>,
    variant: ButtonVariant,
    size: Size,
    density: Option<Density>,
    start_icon: Option<AnyElement>,
    end_icon: Option<AnyElement>,
    href: Option<SharedString>,
    loading: bool,
    disabled: bool,
    full_width: bool,
    on_click: Option<ClickHandler>,
}

impl Button {
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            accessibility_label: None,
            variant: ButtonVariant::default(),
            size: Size::default(),
            density: None,
            start_icon: None,
            end_icon: None,
            href: None,
            loading: false,
            disabled: false,
            full_width: false,
            on_click: None,
        }
    }

    pub fn variant(mut self, variant: ButtonVariant) -> Self {
        self.variant = variant;
        self
    }

    pub fn size(mut self, size: Size) -> Self {
        self.size = size;
        self
    }

    pub fn density(mut self, density: Density) -> Self {
        self.density = Some(density);
        self
    }

    /// Content before the label, for example an [`crate::Icon`].
    pub fn start_icon(mut self, icon: impl IntoElement) -> Self {
        self.start_icon = Some(icon.into_any_element());
        self
    }

    /// Content after the label, for example an [`crate::Icon`].
    pub fn end_icon(mut self, icon: impl IntoElement) -> Self {
        self.end_icon = Some(icon.into_any_element());
        self
    }

    /// Opens this address and has the role of a link.
    pub fn href(mut self, href: impl Into<SharedString>) -> Self {
        self.href = Some(href.into());
        self
    }

    /// Shows a spinner and ignores clicks.
    pub fn loading(mut self, loading: bool) -> Self {
        self.loading = loading;
        self
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    pub fn full_width(mut self, full_width: bool) -> Self {
        self.full_width = full_width;
        self
    }

    /// Replaces the label for screen readers. The default is the visible label.
    pub fn accessibility_label(mut self, label: impl Into<SharedString>) -> Self {
        self.accessibility_label = Some(label.into());
        self
    }

    pub fn on_click(
        mut self,
        handler: impl Fn(&ClickEvent, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_click = Some(Box::new(handler));
        self
    }
}

impl RenderOnce for Button {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx).with_density(self.density);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let (background, hover, text, border) = match self.variant {
            ButtonVariant::Primary => (
                color(palette.accent),
                color(palette.accent_hover),
                color(palette.accent_contrast),
                transparent_black(),
            ),
            ButtonVariant::Secondary => (
                color(palette.surface_raised),
                color(palette.surface_muted),
                color(palette.text_strong),
                color(palette.border),
            ),
            ButtonVariant::Ghost => (
                transparent_black(),
                color(palette.accent_soft),
                color(palette.accent),
                transparent_black(),
            ),
            ButtonVariant::Danger => (
                color(palette.danger_solid),
                color(palette.danger_solid_hover),
                color(palette.danger_contrast),
                transparent_black(),
            ),
        };
        let (padding_block, padding_inline) = match self.size {
            Size::Sm => (metrics.space_1, metrics.space_3),
            Size::Md => (metrics.space_2, metrics.space_4),
            Size::Lg => (metrics.space_3, metrics.space_5),
        };
        let font_size = theme.control_font_size(self.size);
        let inactive = self.disabled || self.loading;
        let focus = window
            .use_keyed_state((self.id.clone(), "focus"), cx, |_, cx| cx.focus_handle())
            .read(cx)
            .clone();
        let ring = focus_visible(&focus, window);
        let spinner_id = (self.id.clone(), "spinner");
        let label = self.label.clone();
        let loading = self.loading;
        let opacity = if inactive { 0.55 } else { 1. };
        let text = mix(color(palette.canvas), text, opacity);
        let href = self.href;
        let on_click = self.on_click;

        let button = base::Button::new(self.id)
            .track_focus(&focus)
            .accessibility_label(self.accessibility_label.unwrap_or(self.label))
            .when(href.is_some(), |this| this.role(Role::Link))
            .disabled(inactive)
            .when(loading, |this| {
                this.a11y_synthetic_children(|node| node.parent_node().set_busy())
            })
            .flex_none()
            .whitespace_nowrap()
            .min_h(theme.control_height(self.size))
            .when(self.full_width, |this| this.w_full())
            .px(length(padding_inline))
            .py(length(padding_block))
            .gap(length(metrics.space_2))
            .border_1()
            .border_color(border.opacity(opacity))
            .rounded(length(metrics.radius_md))
            .bg(background.opacity(opacity))
            .text_color(text)
            .text_size(font_size)
            .font_weight(gpui::FontWeight(FONT_WEIGHT_SEMIBOLD))
            .cursor(if inactive {
                CursorStyle::OperationNotAllowed
            } else {
                CursorStyle::PointingHand
            })
            .when(!inactive, |this| {
                this.hover(|style| style.bg(hover)).active(|style| {
                    style.shadow(vec![BoxShadow {
                        color: text.opacity(0.28),
                        offset: point(px(0.), px(0.)),
                        blur_radius: px(0.),
                        spread_radius: px(1.),
                        inset: true,
                    }])
                })
            })
            .when(href.is_some() || on_click.is_some(), |this| {
                this.on_click(move |event, window, cx| {
                    if let Some(on_click) = &on_click {
                        on_click(event, window, cx);
                    }
                    if let Some(href) = &href {
                        cx.open_url(href);
                    }
                })
            })
            .when(loading, |this| {
                this.child(spinner(spinner_id, font_size, text, window, cx))
            })
            .when(!loading, |this| this.children(self.start_icon))
            .child(label)
            .when(!loading, |this| this.children(self.end_icon));

        scoped(
            theme.density,
            focus_ring(button, ring, length(metrics.radius_md), &theme),
        )
    }
}
