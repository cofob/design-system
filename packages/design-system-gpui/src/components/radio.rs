use std::{rc::Rc, time::Duration};

use gpui::{
    App, ElementId, FocusHandle, IntoElement, ParentElement as _, RenderOnce, SharedString,
    StatefulInteractiveElement as _, Styled as _, Window, div, prelude::FluentBuilder as _,
};
use gpui_kit::base::{self, Transition};

use crate::{
    components::{
        choice::{ChoiceRow, choice_field, choice_opacity, mark_scale},
        text_flow::{TextPart, label},
        value::value,
    },
    focus_ring::{focus_ring, focus_visible},
    focus_target::{focus_target, forward_focus},
    scope,
    theme::{Size, Theme, color, length, mix},
    tokens::DURATION_FAST,
};

type CheckedHandler = Rc<dyn Fn(bool, &mut Window, &mut App)>;

/// One of several choices. Use a [`crate::RadioGroup`], which moves between them with the arrow keys.
#[derive(IntoElement)]
pub struct Radio {
    id: ElementId,
    label: Vec<TextPart>,
    accessibility_label: Option<SharedString>,
    description: Option<SharedString>,
    checked: Option<bool>,
    default_checked: bool,
    size: Size,
    disabled: bool,
    on_checked_change: Option<CheckedHandler>,
    focus_target: Option<FocusHandle>,
}

focus_target!(Radio);

impl Radio {
    pub fn new(id: impl Into<ElementId>, label: impl Into<TextPart>) -> Self {
        Self {
            id: id.into(),
            label: vec![label.into()],
            accessibility_label: None,
            description: None,
            checked: None,
            default_checked: false,
            size: Size::default(),
            disabled: false,
            on_checked_change: None,
            focus_target: None,
        }
    }

    /// Adds text or a small element to the label.
    pub fn child(mut self, part: impl Into<TextPart>) -> Self {
        self.label.push(part.into());
        self
    }

    /// Shows only the mark. The label is next to it in another form.
    pub(crate) fn without_label(mut self) -> Self {
        self.label.clear();
        self
    }

    /// The name for screen readers. The default is the label.
    pub fn accessibility_label(mut self, label: impl Into<SharedString>) -> Self {
        self.accessibility_label = Some(label.into());
        self
    }

    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.description = Some(description.into());
        self
    }

    /// Sets the value from outside. Update it in [`Radio::on_checked_change`].
    pub fn checked(mut self, checked: bool) -> Self {
        self.checked = Some(checked);
        self
    }

    /// The first value, when the radio button keeps it. Radio buttons outside of a group do not turn each other off.
    pub fn default_checked(mut self, checked: bool) -> Self {
        self.default_checked = checked;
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
        self.on_checked_change = Some(Rc::new(handler));
        self
    }
}

/// The focus of the radio button with this identifier.
pub(crate) fn radio_focus(id: &ElementId, window: &mut Window, cx: &mut App) -> FocusHandle {
    window
        .use_keyed_state((id.clone(), "focus"), cx, |_, cx| cx.focus_handle())
        .read(cx)
        .clone()
}

impl RenderOnce for Radio {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let disabled = self.disabled || scope::values().disabled;
        let (checked, set) = value(&self.id, self.checked, || self.default_checked, window, cx);
        let focus = radio_focus(&self.id, window, cx);
        forward_focus(self.focus_target.as_ref(), &focus, window, cx);
        let progress = base::transition(
            (self.id.clone(), "progress"),
            if checked { 1. } else { 0. },
            Transition::new(Duration::from_secs_f32(DURATION_FAST / 1000.)),
            window,
            cx,
        );
        let opacity = choice_opacity(disabled);
        let side = metrics.icon_4_5 * mark_scale(self.size);
        let dot = side * 0.5 / 1.125 * (0.5 + 0.5 * progress);
        let mark = div()
            .flex()
            .items_center()
            .justify_center()
            .size(length(side))
            .border_1()
            .border_color(
                mix(
                    color(palette.border_strong),
                    color(palette.accent),
                    progress,
                )
                .opacity(opacity),
            )
            .rounded_full()
            .bg(color(palette.surface_raised).opacity(opacity))
            .child(
                div()
                    .flex_none()
                    .size(length(dot))
                    .rounded_full()
                    .bg(color(palette.accent).opacity(progress * opacity)),
            );
        let ring = focus_ring(
            mark,
            focus_visible(&focus, window),
            length(side / 2.),
            &theme,
        );
        let name = self
            .accessibility_label
            .unwrap_or_else(|| label(&self.label));
        let on_checked_change = self.on_checked_change;
        let control = base::Radio::new(self.id.clone())
            .track_focus(&focus)
            .accessibility_label(name)
            .when_some(self.description.clone(), |this, description| {
                this.aria_description(description)
            })
            .checked(checked)
            .disabled(disabled)
            .on_change(move |checked, _, window, cx| {
                set(checked, cx);
                if let Some(on_checked_change) = &on_checked_change {
                    on_checked_change(checked, window, cx);
                }
            });
        let row = ChoiceRow {
            mark: ring,
            mark_height: side,
            label: self.label,
            description: self.description,
            size: self.size,
            disabled,
        };
        choice_field(self.id, row.fill(control, &theme), None, &theme)
    }
}
