use std::rc::Rc;

use gpui::{
    App, CursorStyle, Div, ElementId, FontWeight, InteractiveElement as _, IntoElement,
    ParentElement as _, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, Window, accesskit::AriaCurrent, div, prelude::FluentBuilder as _, relative,
};
use gpui_kit::base;

use crate::{
    Icon,
    focus_ring::{focus_ring, focus_visible},
    icons,
    theme::{Theme, color, length},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

/// The state of a [`StepperItem`].
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum StepState {
    Complete,
    Current,
    Upcoming,
    Error,
}

/// A step of a [`Stepper`].
#[derive(Clone)]
pub struct StepperItem {
    id: SharedString,
    label: SharedString,
    description: Option<SharedString>,
    state: Option<StepState>,
    disabled: bool,
}

impl StepperItem {
    pub fn new(id: impl Into<SharedString>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            description: None,
            state: None,
            disabled: false,
        }
    }

    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.description = Some(description.into());
        self
    }

    /// The default depends on the current step.
    pub fn state(mut self, state: StepState) -> Self {
        self.state = Some(state);
        self
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }
}

type StepHandler = Rc<dyn Fn(&SharedString, &mut Window, &mut App)>;

/// The steps of a process.
#[derive(IntoElement)]
pub struct Stepper {
    id: ElementId,
    label: SharedString,
    current_step: SharedString,
    items: Vec<StepperItem>,
    vertical: bool,
    complete_label: SharedString,
    error_label: SharedString,
    on_step_change: Option<StepHandler>,
}

impl Stepper {
    pub fn new(
        id: impl Into<ElementId>,
        current_step: impl Into<SharedString>,
        items: impl IntoIterator<Item = StepperItem>,
    ) -> Self {
        Self {
            id: id.into(),
            label: "Progress".into(),
            current_step: current_step.into(),
            items: items.into_iter().collect(),
            vertical: false,
            complete_label: "Completed".into(),
            error_label: "Failed".into(),
            on_step_change: None,
        }
    }

    /// The name for screen readers.
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = label.into();
        self
    }

    pub fn vertical(mut self) -> Self {
        self.vertical = true;
        self
    }

    /// Screen readers read this after the name of a completed step.
    pub fn complete_label(mut self, label: impl Into<SharedString>) -> Self {
        self.complete_label = label.into();
        self
    }

    /// Screen readers read this after the name of a failed step.
    pub fn error_label(mut self, label: impl Into<SharedString>) -> Self {
        self.error_label = label.into();
        self
    }

    /// Makes the steps buttons.
    pub fn on_step_change(
        mut self,
        handler: impl Fn(&SharedString, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_step_change = Some(Rc::new(handler));
        self
    }
}

impl RenderOnce for Stepper {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let vertical = self.vertical;
        let mark = length(metrics.icon_8);
        let half = length(metrics.icon_8 / 2.);
        let small = theme.font_size(metrics.font_sm, window);
        let smallest = theme.font_size(metrics.font_xs, window);
        let count = self.items.len();
        let current_index = self
            .items
            .iter()
            .position(|item| item.id == self.current_step);
        let items: Vec<_> = self
            .items
            .into_iter()
            .enumerate()
            .map(|(index, item)| {
                let state = item.state.unwrap_or(match current_index {
                    Some(current) if index < current => StepState::Complete,
                    Some(current) if index == current => StepState::Current,
                    _ => StepState::Upcoming,
                });
                // A failed step can also be the current one.
                let current = state == StepState::Current
                    || (state == StepState::Error && item.id == self.current_step);
                let state_label = match state {
                    StepState::Complete => Some(&self.complete_label),
                    StepState::Error => Some(&self.error_label),
                    _ => None,
                };
                let name = [Some(&item.label), state_label, item.description.as_ref()]
                    .into_iter()
                    .flatten()
                    .map(|text| &**text)
                    .collect::<Vec<_>>()
                    .join(" ");
                let (border, fill, text) = match state {
                    StepState::Upcoming => (
                        palette.border_strong,
                        palette.surface_raised,
                        palette.text_muted,
                    ),
                    StepState::Error => (
                        palette.danger_solid,
                        palette.danger_solid,
                        palette.danger_contrast,
                    ),
                    _ => (palette.accent, palette.accent, palette.accent_contrast),
                };
                let indicator = div()
                    .flex()
                    .flex_none()
                    .items_center()
                    .justify_center()
                    .size(mark)
                    .rounded_full()
                    .border_1()
                    .border_color(color(border))
                    .bg(color(fill))
                    .text_color(color(text))
                    .text_size(small)
                    .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                    .map(|this| match state {
                        StepState::Complete => {
                            this.child(Icon::new(icons::CHECK).size(metrics.icon_3_5))
                        }
                        StepState::Error => this.child("!"),
                        _ => this.child((index + 1).to_string()),
                    });
                let label = div()
                    .max_w_full()
                    .map(|this| match state {
                        StepState::Current => this
                            .text_color(color(palette.text_strong))
                            .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD)),
                        StepState::Error => this
                            .text_color(color(palette.danger))
                            .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD)),
                        _ => this,
                    })
                    .child(item.label);
                let description = item.description.map(|description| {
                    div()
                        .max_w(length(176.))
                        .text_color(color(palette.text_subtle))
                        .text_size(smallest)
                        .line_height(relative(metrics.line_height_snug))
                        .child(description)
                });
                let place = |this: Div| {
                    this.w_full()
                        .min_w_0()
                        .flex()
                        .rounded(length(metrics.radius_md))
                };
                let content = if vertical {
                    place(div())
                        .gap(length(metrics.space_3))
                        .child(indicator)
                        .child(
                            div()
                                .flex()
                                .flex_col()
                                .min_w_0()
                                .gap(length(metrics.space_1))
                                .child(label)
                                .children(description),
                        )
                } else {
                    place(div())
                        .flex_col()
                        .items_center()
                        .text_center()
                        .gap(length(metrics.space_1))
                        .child(indicator)
                        .child(label)
                        .children(description)
                };
                let mark_current = move |node: &mut gpui::A11ySubtreeBuilder| {
                    if current {
                        node.parent_node().set_aria_current(AriaCurrent::Step);
                    }
                };
                let content = if let Some(on_step_change) = self.on_step_change.clone() {
                    let id = ElementId::from((self.id.clone(), item.id.to_string()));
                    let focus = window
                        .use_keyed_state((id.clone(), "focus"), cx, |_, cx| cx.focus_handle())
                        .read(cx)
                        .clone();
                    let step = item.id;
                    let button = base::Button::new(id)
                        .track_focus(&focus)
                        .accessibility_label(name)
                        .disabled(item.disabled)
                        .block()
                        .w_full()
                        .line_height(relative(metrics.line_height_normal))
                        .cursor(if item.disabled {
                            CursorStyle::OperationNotAllowed
                        } else {
                            CursorStyle::PointingHand
                        })
                        .a11y_synthetic_children(mark_current)
                        .on_click(move |_, window, cx| on_step_change(&step, window, cx))
                        .child(content);
                    focus_ring(
                        button,
                        focus_visible(&focus, window),
                        length(metrics.radius_md),
                        &theme,
                    )
                    .into_any_element()
                } else {
                    div()
                        .id("step")
                        .role(Role::Label)
                        .aria_value(name)
                        .a11y_synthetic_children(mark_current)
                        .child(content)
                        .into_any_element()
                };
                let line = div()
                    .absolute()
                    .bg(color(if state == StepState::Complete {
                        palette.accent
                    } else {
                        palette.border
                    }))
                    .map(|this| {
                        if vertical {
                            this.top(mark)
                                .bottom(length(-metrics.space_3))
                                .left(half)
                                .w(gpui::px(1.))
                        } else {
                            this.top(half)
                                .left(relative(0.5))
                                .right(relative(-0.5))
                                .mx(half)
                                .h(gpui::px(1.))
                        }
                    });
                div()
                    .id(index)
                    .role(Role::ListItem)
                    .aria_position_in_set(index)
                    .aria_size_of_set(count)
                    .relative()
                    .min_w_0()
                    .map(|this| {
                        if vertical {
                            this.min_h(length(metrics.icon_12))
                        } else {
                            this.flex_1()
                        }
                    })
                    .when(index + 1 < count, |this| this.child(line))
                    .child(
                        div()
                            .when(item.disabled, |this| this.opacity(0.55))
                            .child(content),
                    )
            })
            .collect();
        div()
            .id(self.id)
            .role(Role::Navigation)
            .aria_label(self.label)
            .w_full()
            .min_w_0()
            .text_color(color(palette.text_muted))
            .child(
                div()
                    .id("list")
                    .role(Role::List)
                    .flex()
                    .w_full()
                    .when(vertical, |this| {
                        this.flex_col().gap(length(metrics.space_3))
                    })
                    .children(items),
            )
    }
}
