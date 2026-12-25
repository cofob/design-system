use gpui::{
    AnyElement, App, Axis, BoxShadow, ClickEvent, CursorStyle, ElementId, FocusHandle, Hsla,
    InteractiveElement as _, IntoElement, ParentElement as _, RenderOnce, Role, SharedString,
    StatefulInteractiveElement as _, Styled as _, Window, accesskit::Toggled, div, point,
    prelude::FluentBuilder as _, px, transparent_black,
};
use gpui_kit::base;

use crate::{
    components::{field::FieldPlace, spinner::spinner, trigger::Opens},
    focus_ring::{focus_ring, focus_visible},
    scope, shortcut,
    theme::{Size, Theme, color, length, mix},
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
    start_icon: Option<AnyElement>,
    end_icon: Option<AnyElement>,
    href: Option<SharedString>,
    pressed: Option<bool>,
    loading: bool,
    disabled: bool,
    full_width: bool,
    on_click: Option<ClickHandler>,
    opens: Option<Opens>,
    pub(crate) look: Look,
}

/// What other components change in a button.
#[derive(Default)]
pub(crate) struct Look {
    /// The width, the height, and the radius of a button that shows only its icon.
    pub(crate) square: Option<(f32, f32)>,
    pub(crate) text: Option<Hsla>,
    pub(crate) hover: Option<Hsla>,
    pub(crate) background: Option<Hsla>,
    /// The label is at the start and the icon at the end of this width.
    pub(crate) min_width: Option<f32>,
    pub(crate) weight: Option<f32>,
    /// Other keys than Tab move the focus here.
    pub(crate) skipped_by_tab: bool,
    pub(crate) border: Option<Hsla>,
    pub(crate) padding: Option<f32>,
    /// The handle, if another element moves the focus to the button.
    pub(crate) focus: Option<FocusHandle>,
}

impl Button {
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            accessibility_label: None,
            variant: ButtonVariant::default(),
            size: Size::default(),
            start_icon: None,
            end_icon: None,
            href: None,
            pressed: None,
            loading: false,
            disabled: false,
            full_width: false,
            on_click: None,
            opens: None,
            look: Look::default(),
        }
    }

    pub(crate) fn name(&self) -> SharedString {
        self.accessibility_label
            .clone()
            .unwrap_or_else(|| self.label.clone())
    }

    pub(crate) fn opens(mut self, opens: Opens) -> Self {
        self.opens = Some(opens);
        self
    }

    pub fn variant(mut self, variant: ButtonVariant) -> Self {
        self.variant = variant;
        self
    }

    pub fn size(mut self, size: Size) -> Self {
        self.size = size;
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

    /// Tells screen readers that the button turns something on and off. The variant shows it on the screen.
    pub fn pressed(mut self, pressed: bool) -> Self {
        self.pressed = Some(pressed);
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
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let group = scope::values().group;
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
                match group {
                    Some(_) => color(palette.border),
                    None => transparent_black(),
                },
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
        let inactive = self.disabled || scope::values().disabled || self.loading;
        let focus = self.look.focus.clone().unwrap_or_else(|| {
            window
                .use_keyed_state((self.id.clone(), "focus"), cx, |_, cx| cx.focus_handle())
                .read(cx)
                .clone()
        });
        let ring = focus_visible(&focus, window);
        let spinner_id = (self.id.clone(), "spinner");
        let label = self.label.clone();
        let loading = self.loading;
        let opacity = if inactive { 0.55 } else { 1. };
        let text = mix(
            color(palette.canvas),
            self.look.text.unwrap_or(text),
            opacity,
        );
        let border = self.look.border.unwrap_or(border);
        let href = self.href;
        let on_click = self.on_click;
        let expanded = self.opens.as_ref().map(|opens| opens.open);
        let popup = self.opens.as_ref().and_then(|opens| opens.popup);
        let keys = self.opens.as_ref().and_then(|opens| opens.shortcut.clone());
        let on_press = self.opens.map(|opens| opens.on_press);
        let square = self.look.square;
        let radius = square.map_or(metrics.radius_md, |(_, radius)| radius);
        // In an attached group only the ends are round.
        let corner = |first: bool, last: bool| {
            let round = group.is_none_or(|group| (group.first || !first) && (group.last || !last));
            length(if round { radius } else { 0. })
        };
        let vertical = group.is_some_and(|group| group.axis == Axis::Vertical);
        // Two filled buttons in a group need a line between them.
        let divider = group.filter(|group| {
            !group.first && matches!(self.variant, ButtonVariant::Primary | ButtonVariant::Danger)
        });

        let button = base::Button::new(self.id)
            .track_focus(&focus)
            .tab_stop(!self.look.skipped_by_tab)
            .accessibility_label(self.accessibility_label.unwrap_or(self.label))
            .when(href.is_some(), |this| this.role(Role::Link))
            .when_some(self.pressed, |this, pressed| {
                this.aria_toggled(if pressed {
                    Toggled::True
                } else {
                    Toggled::False
                })
            })
            .when_some(expanded, |this, open| this.aria_expanded(open))
            .when_some(popup, |this, popup| {
                this.a11y_synthetic_children(move |node| node.parent_node().set_has_popup(popup))
            })
            .when_some(keys, |this, keys| {
                this.a11y_synthetic_children(move |node| {
                    node.parent_node()
                        .set_keyboard_shortcut(shortcut::format(&keys));
                })
            })
            .disabled(inactive)
            .when(loading, |this| {
                this.a11y_synthetic_children(|node| node.parent_node().set_busy())
            })
            .flex_none()
            .whitespace_nowrap()
            .map(|this| match square {
                Some((side, _)) => this.size(length(side)),
                None => this
                    .min_h(theme.control_height(self.size))
                    .px(length(self.look.padding.unwrap_or(padding_inline)))
                    .py(length(padding_block)),
            })
            .when(self.full_width || (vertical && square.is_none()), |this| {
                this.w_full()
            })
            .when_some(self.look.min_width, |this, width| {
                this.min_w(length(width)).justify_between()
            })
            .gap(length(metrics.space_2))
            .border_1()
            .border_color(border.opacity(opacity))
            .rounded_tl(corner(true, false))
            .rounded_tr(corner(vertical, !vertical))
            .rounded_bl(corner(!vertical, vertical))
            .rounded_br(corner(false, true))
            .bg(self.look.background.unwrap_or(background).opacity(opacity))
            .text_color(text)
            .text_size(font_size)
            .font_weight(gpui::FontWeight(
                self.look.weight.unwrap_or(FONT_WEIGHT_SEMIBOLD),
            ))
            .cursor(if inactive {
                CursorStyle::OperationNotAllowed
            } else {
                CursorStyle::PointingHand
            })
            .when(!inactive, |this| {
                this.hover(|style| style.bg(self.look.hover.unwrap_or(hover)))
                    .active(|style| {
                        style.shadow(vec![BoxShadow {
                            color: text.opacity(0.28),
                            offset: point(px(0.), px(0.)),
                            blur_radius: px(0.),
                            spread_radius: px(1.),
                            inset: true,
                        }])
                    })
            })
            .when(
                href.is_some() || on_click.is_some() || on_press.is_some(),
                |this| {
                    this.on_click(move |event, window, cx| {
                        if let Some(on_click) = &on_click {
                            on_click(event, window, cx);
                        }
                        if let Some(href) = &href {
                            cx.open_url(href);
                        }
                        if let Some(on_press) = &on_press {
                            on_press(window, cx);
                        }
                    })
                },
            )
            .when(divider.is_some(), |this| {
                let line = div()
                    .absolute()
                    .top(px(-1.))
                    .left(px(-1.))
                    .bg(text.opacity(0.45));
                this.relative().child(if vertical {
                    line.right(px(-1.)).h(px(1.))
                } else {
                    line.bottom(px(-1.)).w(px(1.))
                })
            })
            .when(loading, |this| {
                this.child(spinner(spinner_id, font_size, text))
            })
            .when(!loading, |this| this.children(self.start_icon))
            .when(square.is_none(), |this| this.child(label))
            .when(!loading, |this| this.children(self.end_icon));

        let button = focus_ring(button, ring, length(radius), &theme);
        // In a FieldLayout the button is below the fields and not below the labels.
        let place = scope::values().field;
        match place {
            FieldPlace::Side(_) | FieldPlace::Form if square.is_none() && !self.full_width => div()
                .flex()
                .pl(length(place.indent(&theme)))
                .child(button)
                .into_any_element(),
            _ => button.into_any_element(),
        }
    }
}
