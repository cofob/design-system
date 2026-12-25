use std::time::Duration;

use gpui::{
    App, ElementId, FocusHandle, IntoElement, ParentElement as _, RenderOnce, SharedString,
    StatefulInteractiveElement as _, Styled as _, Window, div, prelude::FluentBuilder as _,
};
use gpui_kit::base::{self, Easing, Transition};

use crate::{
    components::choice::{ChoiceRow, choice_field, choice_opacity, mark_scale},
    focus_ring::{focus_ring, focus_visible},
    focus_target::{focus_target, forward_focus},
    scope,
    theme::{Size, Theme, color, length, mix, shadow},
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
    disabled: bool,
    on_checked_change: Option<ChangeHandler>,
    focus_target: Option<FocusHandle>,
}

focus_target!(Switch);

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
            disabled: false,
            on_checked_change: None,
            focus_target: None,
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

    pub fn error(mut self, error: Option<impl Into<SharedString>>) -> Self {
        self.error = error.map(Into::into);
        self
    }

    pub fn size(mut self, size: Size) -> Self {
        self.size = size;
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

impl RenderOnce for Switch {
    fn render(mut self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        self.disabled |= scope::values().disabled;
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
        forward_focus(self.focus_target.as_ref(), &focus, window, cx);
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

        let scale = mark_scale(self.size);
        let unit = metrics.icon_4_5;
        let (track_width, track_height) = ((unit * 2. + 4.) * scale, (unit + 4.) * scale);
        let opacity = choice_opacity(self.disabled);
        let canvas = color(palette.canvas);
        let thumb = mix(
            color(palette.text_subtle),
            color(palette.accent_contrast),
            progress,
        );
        let thumb = div()
            .flex_none()
            .size(length((unit - 2.) * scale))
            .ml(length(unit * 1.1 / 1.125 * scale * progress))
            .rounded_full()
            .bg(mix(canvas, thumb, opacity))
            .shadow(shadow(if theme.dark {
                SHADOW_XS_DARK
            } else {
                SHADOW_XS_LIGHT
            }));
        let track = div()
            .flex()
            .flex_none()
            .items_center()
            .w(length(track_width))
            .h(length(track_height))
            .p(length(2. * scale))
            .border_1()
            // The background is also below the border, so the accent needs no border.
            .border_color(
                mix(
                    color(palette.border_strong),
                    color(palette.accent).opacity(0.),
                    progress,
                )
                .opacity(opacity),
            )
            .rounded_full()
            .bg(mix(
                color(palette.surface_muted),
                color(palette.accent),
                progress,
            )
            .opacity(opacity))
            .child(thumb);
        let ring = focus_ring(track, ring, length(track_height / 2.), &theme);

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
            });
        let row = ChoiceRow {
            mark: ring,
            mark_height: track_height,
            label: if self.label_hidden {
                Vec::new()
            } else {
                vec![label.into()]
            },
            description: self.description,
            size: self.size,
            disabled: self.disabled,
        };
        choice_field(self.id, row.fill(control, &theme), self.error, &theme)
    }
}
