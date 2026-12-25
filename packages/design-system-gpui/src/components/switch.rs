use std::time::Duration;

use gpui::{
    App, BoxShadow, CursorStyle, ElementId, Hsla, InteractiveElement as _, IntoElement,
    ParentElement as _, RenderOnce, Rgba, SharedString, StatefulInteractiveElement as _,
    Styled as _, Window, div, point, prelude::FluentBuilder as _, px, relative,
};
use gpui_kit::base::{self, Easing, Transition};

use crate::{
    components::field::FieldMessage,
    focus_ring::{focus_ring, focus_visible},
    theme::{Density, Size, Theme, color, length},
    theme_provider::scoped,
    tokens::{DURATION_NORMAL, EASE_EMPHASIZED, SHADOW_XS_DARK, SHADOW_XS_LIGHT},
};

type ChangeHandler = Box<dyn Fn(bool, &mut Window, &mut App)>;

/// Turns a setting on or off.
#[derive(IntoElement)]
pub struct Switch {
    id: ElementId,
    label: SharedString,
    label_hidden: bool,
    checked: Option<bool>,
    default_checked: bool,
    description: Option<SharedString>,
    error: Option<SharedString>,
    size: Size,
    density: Option<Density>,
    disabled: bool,
    on_checked_change: Option<ChangeHandler>,
}

impl Switch {
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            label_hidden: false,
            checked: None,
            default_checked: false,
            description: None,
            error: None,
            size: Size::default(),
            density: None,
            disabled: false,
            on_checked_change: None,
        }
    }

    /// Keeps the label only for screen readers.
    pub fn label_hidden(mut self, label_hidden: bool) -> Self {
        self.label_hidden = label_hidden;
        self
    }

    /// The value, when the application keeps it. Update it in `on_checked_change`.
    pub fn checked(mut self, checked: bool) -> Self {
        self.checked = Some(checked);
        self
    }

    /// The first value, when the switch keeps it.
    pub fn default_checked(mut self, checked: bool) -> Self {
        self.default_checked = checked;
        self
    }

    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.description = Some(description.into());
        self
    }

    pub fn error(mut self, error: impl Into<SharedString>) -> Self {
        self.error = Some(error.into());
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

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    pub fn on_checked_change(
        mut self,
        handler: impl Fn(bool, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_checked_change = Some(Box::new(handler));
        self
    }
}

fn mix(from: Hsla, to: Hsla, amount: f32) -> Hsla {
    let (from, to) = (Rgba::from(from), Rgba::from(to));
    let mix = |from: f32, to: f32| from + (to - from) * amount;
    Rgba {
        r: mix(from.r, to.r),
        g: mix(from.g, to.g),
        b: mix(from.b, to.b),
        a: mix(from.a, to.a),
    }
    .into()
}

impl RenderOnce for Switch {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx).with_density(self.density);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let state = window.use_keyed_state((self.id.clone(), "checked"), cx, |_, _| {
            self.default_checked
        });
        let controlled = self.checked.is_some();
        let checked = self.checked.unwrap_or(*state.read(cx));
        let focus = window
            .use_keyed_state((self.id.clone(), "focus"), cx, |_, cx| cx.focus_handle())
            .read(cx)
            .clone();
        let ring = focus_visible(&focus, window);

        let [x1, y1, x2, y2] = EASE_EMPHASIZED;
        let easing = Easing::cubic_bezier(x1, y1, x2, y2).expect("the token is a valid curve");
        let progress = base::transition(
            (self.id.clone(), "progress"),
            if checked { 1. } else { 0. },
            Transition::new(Duration::from_secs_f32(DURATION_NORMAL / 1000.)).easing(easing),
            window,
            cx,
        );

        let scale = match self.size {
            Size::Sm => 0.875,
            Size::Md => 1.,
            Size::Lg => 1.25,
        };
        let unit = metrics.icon_4_5;
        let (track_width, track_height) = ((unit * 2. + 4.) * scale, (unit + 4.) * scale);
        let font_size = theme.control_font_size(self.size);
        let line = font_size.0 * 16. * metrics.line_height_normal;
        let shadow = if theme.dark {
            SHADOW_XS_DARK
        } else {
            SHADOW_XS_LIGHT
        };

        let thumb = div()
            .flex_none()
            .size(length((unit - 2.) * scale))
            .ml(length(unit * 1.1 / 1.125 * scale * progress))
            .rounded_full()
            .bg(mix(
                color(palette.text_subtle),
                color(palette.accent_contrast),
                progress,
            ))
            .shadow(
                shadow
                    .iter()
                    .map(|shadow| BoxShadow {
                        color: color(shadow.color),
                        offset: point(px(shadow.x), px(shadow.y)),
                        blur_radius: px(shadow.blur),
                        spread_radius: px(0.),
                        inset: false,
                    })
                    .collect::<Vec<_>>(),
            );
        let track = div()
            .flex()
            .flex_none()
            .items_center()
            .w(length(track_width))
            .h(length(track_height))
            .p(length(2. * scale))
            .border_1()
            // The background is also below the border, so the accent needs no border.
            .border_color(mix(
                color(palette.border_strong),
                color(palette.accent).opacity(0.),
                progress,
            ))
            .rounded_full()
            .bg(mix(
                color(palette.surface_muted),
                color(palette.accent),
                progress,
            ))
            .child(thumb);
        // The track is in the middle of the first line of the label.
        let track = div()
            .flex_none()
            .mt(length((line - track_height) / 2.))
            .child(focus_ring(track, ring, length(track_height / 2.), &theme));

        let on_checked_change = self.on_checked_change;
        let label = self.label.clone();
        let control = base::Switch::new(self.id.clone())
            .track_focus(&focus)
            .accessibility_label(self.label)
            .checked(checked)
            .disabled(self.disabled)
            .when_some(self.description.clone(), |this, description| {
                this.aria_description(description)
            })
            .on_change(move |checked, _, window, cx| {
                if !controlled {
                    state.update(cx, |state, cx| {
                        *state = checked;
                        cx.notify();
                    });
                }
                if let Some(on_checked_change) = &on_checked_change {
                    on_checked_change(checked, window, cx);
                }
            })
            .flex()
            .flex_none()
            .items_start()
            .gap(length(metrics.space_2))
            .py(length(((metrics.target_size - line) / 2.).max(0.)))
            .text_size(font_size)
            .line_height(relative(metrics.line_height_normal))
            .cursor(if self.disabled {
                CursorStyle::OperationNotAllowed
            } else {
                CursorStyle::PointingHand
            })
            .when(self.disabled, |this| this.opacity(0.52))
            .child(track)
            .when(!self.label_hidden, |this| {
                this.child(div().flex().flex_col().min_w_0().child(label).when_some(
                    self.description,
                    |this, description| {
                        this.child(
                            div()
                                .text_size(length(metrics.font_sm.large))
                                .text_color(color(palette.text_muted))
                                .child(description),
                        )
                    },
                ))
            });

        scoped(
            theme.density,
            div()
                .id((self.id, "field"))
                .flex()
                .flex_col()
                .items_start()
                .gap(length(metrics.space_1))
                .child(control)
                .children(FieldMessage::new(self.error, None, &theme)),
        )
    }
}
