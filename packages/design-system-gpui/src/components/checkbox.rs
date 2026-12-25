use std::time::Duration;

use gpui::{
    App, ElementId, FocusHandle, IntoElement, ParentElement as _, RenderOnce, SharedString,
    StatefulInteractiveElement as _, Styled as _, Window, div, prelude::FluentBuilder as _,
};
use gpui_kit::base::{self, CheckboxState, Easing, Transition};

use crate::{
    components::{
        choice::{ChoiceRow, choice_field, choice_opacity, mark_scale},
        text_flow::{TextPart, label},
        value::value,
    },
    focus_ring::{focus_ring, focus_visible},
    focus_target::{focus_target, forward_focus},
    icon::Icon,
    icons, scope,
    theme::{Size, Theme, color, length, mix},
    tokens::{DURATION_NORMAL, EASE_STANDARD},
};

type ChangeHandler = Box<dyn Fn(bool, &mut Window, &mut App)>;

/// Turns one thing on or off, for example in a form. For a setting that changes at once, use [`crate::Switch`].
#[derive(IntoElement)]
pub struct Checkbox {
    id: ElementId,
    label: Vec<TextPart>,
    accessibility_label: Option<SharedString>,
    description: Option<SharedString>,
    error: Option<SharedString>,
    checked: Option<bool>,
    default_checked: bool,
    indeterminate: bool,
    size: Size,
    required: bool,
    disabled: bool,
    on_checked_change: Option<ChangeHandler>,
    focus_target: Option<FocusHandle>,
}

focus_target!(Checkbox);

impl Checkbox {
    pub fn new(id: impl Into<ElementId>, label: impl Into<TextPart>) -> Self {
        Self {
            id: id.into(),
            label: vec![label.into()],
            accessibility_label: None,
            description: None,
            error: None,
            checked: None,
            default_checked: false,
            indeterminate: false,
            size: Size::default(),
            required: false,
            disabled: false,
            on_checked_change: None,
            focus_target: None,
        }
    }

    /// Adds text or a [`crate::Link`] to the label.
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

    pub fn error(mut self, error: Option<impl Into<SharedString>>) -> Self {
        self.error = error.map(Into::into);
        self
    }

    /// Sets the value from outside. Update it in [`Checkbox::on_checked_change`].
    pub fn checked(mut self, checked: bool) -> Self {
        self.checked = Some(checked);
        self
    }

    /// The first value, when the checkbox keeps it.
    pub fn default_checked(mut self, checked: bool) -> Self {
        self.default_checked = checked;
        self
    }

    /// Shows that only some of the things below this checkbox are on.
    pub fn indeterminate(mut self, indeterminate: bool) -> Self {
        self.indeterminate = indeterminate;
        self
    }

    pub fn size(mut self, size: Size) -> Self {
        self.size = size;
        self
    }

    pub fn required(mut self, required: bool) -> Self {
        self.required = required;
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

impl RenderOnce for Checkbox {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let disabled = self.disabled || scope::values().disabled;
        let invalid = self.error.is_some() || scope::values().invalid;
        let (checked, set) = value(&self.id, self.checked, || self.default_checked, window, cx);
        let state = match (self.indeterminate, checked) {
            (true, _) => CheckboxState::Indeterminate,
            (false, true) => CheckboxState::Checked,
            (false, false) => CheckboxState::Unchecked,
        };
        let focus = window
            .use_keyed_state((self.id.clone(), "focus"), cx, |_, cx| cx.focus_handle())
            .read(cx)
            .clone();
        forward_focus(self.focus_target.as_ref(), &focus, window, cx);
        let [x1, y1, x2, y2] = EASE_STANDARD;
        let easing = Easing::cubic_bezier(x1, y1, x2, y2).expect("the token is a valid curve");
        let progress = base::transition(
            (self.id.clone(), "progress"),
            if state == CheckboxState::Unchecked {
                0.
            } else {
                1.
            },
            Transition::new(Duration::from_secs_f32(DURATION_NORMAL / 1000.)).easing(easing),
            window,
            cx,
        );
        let opacity = choice_opacity(disabled);
        let side = metrics.icon_4_5 * mark_scale(self.size);
        // Only a group shows its error at the boxes.
        let border = color(
            if scope::values().invalid && state == CheckboxState::Unchecked {
                palette.danger
            } else {
                palette.border_strong
            },
        );
        let accent = color(palette.accent);
        let mark = div()
            .size(length(side))
            .border_1()
            .border_color(mix(border, accent, progress).opacity(opacity))
            .rounded(length(metrics.radius_xs))
            .bg(mix(color(palette.surface_raised), accent, progress).opacity(opacity))
            .text_color(color(palette.accent_contrast).opacity(progress))
            .child(
                div().m(gpui::px(-1.)).child(
                    Icon::new(if self.indeterminate {
                        icons::CHOICE_DASH
                    } else {
                        icons::CHOICE_CHECK
                    })
                    .size(side),
                ),
            );
        let ring = focus_ring(
            mark,
            focus_visible(&focus, window),
            length(metrics.radius_xs),
            &theme,
        );

        let name = self
            .accessibility_label
            .unwrap_or_else(|| label(&self.label));
        let about = self.error.clone().or(self.description.clone());
        let required = self.required;
        let on_checked_change = self.on_checked_change;
        let control = base::Checkbox::new(self.id.clone())
            .track_focus(&focus)
            .accessibility_label(name)
            .when_some(about, |this, about| this.aria_description(about))
            .a11y_synthetic_children(move |node| {
                if required {
                    node.parent_node().set_required();
                }
                if invalid {
                    node.parent_node()
                        .set_invalid(gpui::accesskit::Invalid::True);
                }
            })
            .state(state)
            .disabled(disabled)
            .on_change(move |_, _, window, cx| {
                set(!checked, cx);
                if let Some(on_checked_change) = &on_checked_change {
                    on_checked_change(!checked, window, cx);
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
        choice_field(self.id, row.fill(control, &theme), self.error, &theme)
    }
}
