use std::{rc::Rc, time::Duration};

use gpui::{
    Anchor, Animation, AnimationExt as _, AnyElement, App, Context, ElementId, Entity, FocusHandle,
    FontWeight, InteractiveElement as _, IntoElement, ParentElement as _, RenderOnce, Role,
    SharedString, StatefulInteractiveElement as _, Styled as _, Task, Window, accesskit::Live,
    anchored, deferred, div, point, prelude::FluentBuilder as _,
};

use crate::{
    Button, ButtonVariant,
    components::{
        floating::panel,
        modal::{GlyphButton, enter, glyph_button, keyed_focus},
        open_state::Handler,
        spinner::Spinner,
        tone::Tone,
    },
    theme::{Size, Theme, color, length},
    tokens::{DURATION_NORMAL, FONT_WEIGHT_SEMIBOLD},
};

const DEFAULT_DURATION: Duration = Duration::from_secs(5);
/// How long an expired toast stays after the person stops reading or using it.
const HOLD: Duration = Duration::from_secs(1);
/// Toasts are above all dialogs.
const PRIORITY: usize = 1_000_000;

/// A short message about something that happened.
#[derive(Clone)]
pub struct Toast {
    title: SharedString,
    description: Option<SharedString>,
    tone: Tone,
    action: Option<(SharedString, Handler)>,
    duration: Option<Duration>,
    pending: bool,
}

impl Toast {
    pub fn new(title: impl Into<SharedString>) -> Self {
        Self {
            title: title.into(),
            description: None,
            tone: Tone::Neutral,
            action: None,
            duration: None,
            pending: false,
        }
    }

    pub fn title(mut self, title: impl Into<SharedString>) -> Self {
        self.title = title.into();
        self
    }

    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.description = Some(description.into());
        self
    }

    /// The color of the border. Screen readers read a toast with [`Tone::Danger`] at once.
    pub fn tone(mut self, tone: Tone) -> Self {
        self.tone = tone;
        self
    }

    /// A button that closes the toast and runs the function.
    pub fn action(
        mut self,
        label: impl Into<SharedString>,
        handler: impl Fn(&mut Window, &mut App) + 'static,
    ) -> Self {
        self.action = Some((label.into(), Rc::new(handler)));
        self
    }

    /// How long the toast stays. With zero it stays until the person closes it.
    pub fn duration(mut self, duration: Duration) -> Self {
        self.duration = Some(duration);
        self
    }

    /// Shows a spinner. A pending toast stays.
    pub fn pending(mut self, pending: bool) -> Self {
        self.pending = pending;
        self
    }
}

impl From<&'static str> for Toast {
    fn from(title: &'static str) -> Self {
        Self::new(title)
    }
}

/// The identifier of a shown toast.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct ToastId(usize);

struct Shown {
    id: ToastId,
    toast: Toast,
    /// Changes when the toast changes, so that an old timer does nothing.
    timer: Option<Task<()>>,
    closing: bool,
    hovered: bool,
    focused: bool,
}

/// The toasts of an application or of a part of it. A [`ToastViewport`] shows them.
pub struct ToastProvider {
    toasts: Vec<Shown>,
    next: usize,
    default_duration: Duration,
    limit: usize,
    /// The focus outside of the toasts.
    back: Option<FocusHandle>,
}

impl Default for ToastProvider {
    fn default() -> Self {
        Self {
            toasts: Vec::new(),
            next: 0,
            default_duration: DEFAULT_DURATION,
            limit: 5,
            back: None,
        }
    }
}

impl ToastProvider {
    pub fn new() -> Self {
        Self::default()
    }

    /// The default is 5 seconds.
    pub fn default_duration(mut self, duration: Duration) -> Self {
        self.default_duration = duration;
        self
    }

    /// The most toasts at the same time. The oldest one closes first. The default is 5.
    pub fn limit(mut self, limit: usize) -> Self {
        self.limit = limit;
        self
    }

    pub fn show(&mut self, toast: impl Into<Toast>, cx: &mut Context<Self>) -> ToastId {
        let id = ToastId(self.next);
        self.next += 1;
        self.toasts.push(Shown {
            id,
            toast: toast.into(),
            timer: None,
            closing: false,
            hovered: false,
            focused: false,
        });
        let surplus = self.toasts.len().saturating_sub(self.limit);
        self.toasts.drain(..surplus);
        self.start_timer(id, None, cx);
        cx.notify();
        id
    }

    /// Changes a toast and starts its time again. Returns whether the toast is still there.
    pub fn update(
        &mut self,
        id: ToastId,
        change: impl FnOnce(Toast) -> Toast,
        cx: &mut Context<Self>,
    ) -> bool {
        let Some(shown) = self.find(id).filter(|shown| !shown.closing) else {
            return false;
        };
        shown.toast = change(shown.toast.clone());
        self.start_timer(id, None, cx);
        cx.notify();
        true
    }

    pub fn dismiss(&mut self, id: ToastId, cx: &mut Context<Self>) {
        let reduce_motion = cx.reduce_motion();
        let Some(shown) = self.find(id) else {
            return;
        };
        if reduce_motion {
            self.toasts.retain(|shown| shown.id != id);
        } else if !shown.closing {
            shown.closing = true;
            shown.timer = Some(cx.spawn(async move |this, cx| {
                let time = Duration::from_secs_f32(DURATION_NORMAL / 1000.);
                cx.background_executor().timer(time).await;
                this.update(cx, |this, cx| {
                    this.toasts.retain(|shown| shown.id != id);
                    cx.notify();
                })
                .ok();
            }));
        }
        cx.notify();
    }

    /// Closes all toasts at once.
    pub fn clear(&mut self, cx: &mut Context<Self>) {
        self.toasts.clear();
        cx.notify();
    }

    /// Shows a toast while the task runs and another one with its result.
    pub fn follow<T: 'static>(
        &mut self,
        task: Task<T>,
        pending: impl Into<Toast>,
        result: impl FnOnce(&T) -> Toast + 'static,
        cx: &mut Context<Self>,
    ) -> Task<T> {
        let id = self.show(pending.into().pending(true), cx);
        cx.spawn(async move |this, cx| {
            let value = task.await;
            let toast = result(&value);
            this.update(cx, |this, cx| {
                // The person can close the pending toast. The result is still news.
                if !this.update(id, |_| toast.clone(), cx) {
                    this.show(toast, cx);
                }
            })
            .ok();
            value
        })
    }

    fn find(&mut self, id: ToastId) -> Option<&mut Shown> {
        self.toasts.iter_mut().find(|shown| shown.id == id)
    }

    fn start_timer(&mut self, id: ToastId, time: Option<Duration>, cx: &mut Context<Self>) {
        let default = self.default_duration;
        let Some(shown) = self.find(id) else {
            return;
        };
        let time = time.unwrap_or(shown.toast.duration.unwrap_or(default));
        shown.timer = (!shown.toast.pending && !time.is_zero()).then(|| {
            cx.spawn(async move |this, cx| {
                cx.background_executor().timer(time).await;
                this.update(cx, |this, cx| {
                    let held = this
                        .find(id)
                        .is_some_and(|shown| shown.hovered || shown.focused);
                    if held {
                        this.start_timer(id, Some(HOLD), cx);
                    } else {
                        this.dismiss(id, cx);
                    }
                })
                .ok();
            })
        });
    }
}

/// The corner of the window with the toasts.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum ToastPosition {
    TopLeft,
    TopRight,
    BottomLeft,
    #[default]
    BottomRight,
}

/// Shows the toasts of a [`ToastProvider`] above the window. Use one for each window.
#[derive(IntoElement)]
pub struct ToastViewport {
    provider: Entity<ToastProvider>,
    position: ToastPosition,
    label: SharedString,
    close_label: SharedString,
}

impl ToastViewport {
    pub fn new(provider: &Entity<ToastProvider>) -> Self {
        Self {
            provider: provider.clone(),
            position: ToastPosition::default(),
            label: "Notifications".into(),
            close_label: "Dismiss notification".into(),
        }
    }

    pub fn position(mut self, position: ToastPosition) -> Self {
        self.position = position;
        self
    }

    /// The name of the region for screen readers.
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = label.into();
        self
    }

    /// The name of the button that closes a toast.
    pub fn close_label(mut self, label: impl Into<SharedString>) -> Self {
        self.close_label = label.into();
        self
    }

    fn toast(
        &self,
        id: ToastId,
        toast: Toast,
        closing: bool,
        window: &mut Window,
        cx: &mut App,
    ) -> AnyElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let element = ElementId::from(("toast", id.0));
        let focus = keyed_focus(&element, "focus", window, cx);
        let close_focus = keyed_focus(&element, "close-focus", window, cx);
        let provider = &self.provider;
        let dismiss = {
            let (provider, focus) = (provider.clone(), focus.clone());
            Rc::new(move |window: &mut Window, cx: &mut App| {
                let back = provider.update(cx, |provider, cx| {
                    provider.dismiss(id, cx);
                    provider.back.clone()
                });
                if let Some(back) = back.filter(|_| focus.contains_focused(window, cx)) {
                    back.focus(window, cx);
                }
            })
        };
        let close = glyph_button(
            GlyphButton {
                id: "close",
                label: self.close_label.clone(),
                glyph: "×",
                size: metrics.control_height_xs,
                font: metrics.font_md.large,
            },
            &close_focus,
            {
                let dismiss = dismiss.clone();
                move |window, cx| dismiss(window, cx)
            },
            window,
            cx,
        );
        let border = match toast.tone {
            Tone::Success => palette.success_border,
            Tone::Warning => palette.warning_border,
            Tone::Danger => palette.danger_border,
            _ => palette.border,
        };
        let mut name = toast.title.to_string();
        if let Some(description) = &toast.description {
            name += ". ";
            name += description;
        }
        let urgent = toast.tone == Tone::Danger;
        let title = div()
            .flex()
            .items_center()
            .gap(length(metrics.space_2))
            .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
            .text_color(color(palette.text_strong))
            .when(toast.pending, |this| {
                this.child(Spinner::new("spinner").size(Size::Sm).decorative(true))
            })
            .child(div().min_w_0().child(toast.title));
        let hovered = provider.clone();
        let content = panel(&theme)
            .id(element.clone())
            .role(if urgent { Role::Alert } else { Role::Status })
            .aria_label(name)
            .a11y_synthetic_children(move |node| {
                node.parent_node().set_live(if urgent {
                    Live::Assertive
                } else {
                    Live::Polite
                });
            })
            .track_focus(&focus)
            .tab_stop(false)
            .occlude()
            .on_hover(move |hovering, _, cx| {
                hovered.update(cx, |provider, _| {
                    if let Some(shown) = provider.find(id) {
                        shown.hovered = *hovering;
                    }
                });
            })
            .border_color(color(border))
            .flex()
            .flex_col()
            .items_start()
            .w_full()
            .gap(length(metrics.space_2))
            .p(length(metrics.space_4))
            .child(
                div()
                    .flex()
                    .w_full()
                    .items_start()
                    .gap(length(metrics.space_4))
                    .child(div().flex_1().min_w_0().child(title).when_some(
                        toast.description,
                        |this, description| {
                            this.child(
                                div()
                                    .text_size(length(metrics.font_sm.large))
                                    .text_color(color(palette.text_muted))
                                    .child(description),
                            )
                        },
                    ))
                    .child(div().flex_none().m(-length(metrics.space_1)).child(close)),
            )
            .when_some(toast.action, |this, (label, handler)| {
                this.child(
                    div().ml(-length(metrics.space_3)).child(
                        Button::new("action", label)
                            .variant(ButtonVariant::Ghost)
                            .size(Size::Sm)
                            .on_click(move |_, window, cx| {
                                dismiss(window, cx);
                                handler(window, cx);
                            }),
                    ),
                )
            });
        if closing {
            return content
                .with_animation(
                    (element, "exit"),
                    Animation::new(Duration::from_secs_f32(DURATION_NORMAL / 1000.)),
                    |content, progress| content.opacity(1. - progress),
                )
                .into_any_element();
        }
        let distance = match self.position {
            ToastPosition::TopLeft | ToastPosition::TopRight => -metrics.space_3,
            _ => metrics.space_3,
        };
        enter(
            (element, "enter").into(),
            content,
            DURATION_NORMAL,
            cx,
            move |content, rest| content.relative().top(length(distance * rest)),
        )
    }
}

impl RenderOnce for ToastViewport {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let rem = window.rem_size();
        let viewport = window.viewport_size();
        let id = ElementId::from(("toasts", self.provider.entity_id()));
        let toasts: Vec<_> = self
            .provider
            .read(cx)
            .toasts
            .iter()
            .map(|shown| (shown.id, shown.toast.clone(), shown.closing))
            .collect();
        let focus = keyed_focus(&id, "focus", window, cx);
        self.remember_focus(&focus, &toasts, window, cx);
        let empty = toasts.is_empty();
        let toasts: Vec<AnyElement> = toasts
            .into_iter()
            .map(|(id, toast, closing)| self.toast(id, toast, closing, window, cx))
            .collect();
        let inset = length(theme.metrics.space_4).to_pixels(rem);
        let (left, top) = (inset, inset);
        let (right, bottom) = (viewport.width - inset, viewport.height - inset);
        let (anchor, position) = match self.position {
            ToastPosition::TopLeft => (Anchor::TopLeft, point(left, top)),
            ToastPosition::TopRight => (Anchor::TopRight, point(right, top)),
            ToastPosition::BottomLeft => (Anchor::BottomLeft, point(left, bottom)),
            ToastPosition::BottomRight => (Anchor::BottomRight, point(right, bottom)),
        };
        let list = div()
            .id(id)
            .role(Role::Region)
            .aria_label(self.label)
            .track_focus(&focus)
            .tab_stop(false)
            .flex()
            .flex_col()
            .w(length(384.)
                .to_pixels(rem)
                .min(viewport.width - length(32.).to_pixels(rem)))
            .gap(length(theme.metrics.space_2))
            .children(toasts);
        div().absolute().when(!empty, |this| {
            this.child(
                deferred(anchored().anchor(anchor).position(position).child(list))
                    .with_priority(PRIORITY),
            )
        })
    }
}

impl ToastViewport {
    /// Keeps the focus outside of the toasts, which gets it back, and the toast that has it now.
    fn remember_focus(
        &self,
        focus: &FocusHandle,
        toasts: &[(ToastId, Toast, bool)],
        window: &mut Window,
        cx: &mut App,
    ) {
        let outside = window
            .focused(cx)
            .filter(|_| !focus.contains_focused(window, cx));
        let focused: Vec<ToastId> = toasts
            .iter()
            .filter(|(id, _, _)| {
                keyed_focus(&("toast", id.0).into(), "focus", window, cx)
                    .contains_focused(window, cx)
            })
            .map(|(id, _, _)| *id)
            .collect();
        self.provider.update(cx, |provider, _| {
            if outside.is_some() {
                provider.back = outside;
            }
            for shown in &mut provider.toasts {
                shown.focused = focused.contains(&shown.id);
            }
        });
    }
}
