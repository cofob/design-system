use std::{collections::VecDeque, rc::Rc};

use gpui::{
    AnyElement, App, Context, ElementId, Entity, FocusHandle, IntoElement, ParentElement, Render,
    RenderOnce, SharedString, Task, Window, accesskit::HasPopup,
};
use gpui_kit::base;

use crate::{
    Button, ButtonVariant,
    components::{
        modal::{Modal, ModalContent, ModalPlace, keyed_focus, modal, modal_content, with_trigger},
        open_state::{Handler, OpenProps, OpenState, open_props},
        trigger::{Opens, Trigger},
    },
    window::Surface,
};

type TaskHandler = Rc<dyn Fn(&mut Window, &mut App) -> Task<Result<(), SharedString>>>;
type Answer = Box<dyn FnOnce(bool, &mut Window, &mut App)>;

#[derive(Clone)]
enum Confirm {
    Now(Handler),
    Later(TaskHandler),
}

/// The action that runs after the person confirmed.
#[derive(Default)]
struct Run {
    /// It is there while the action runs.
    task: Option<Task<()>>,
    error: Option<SharedString>,
}

/// Asks for one decision. A click outside does not close it.
#[derive(IntoElement)]
pub struct ConfirmDialog {
    id: ElementId,
    title: SharedString,
    description: Option<SharedString>,
    trigger: Option<Trigger>,
    opening: OpenProps,
    danger: bool,
    confirm_label: SharedString,
    cancel_label: SharedString,
    on_confirm: Option<Confirm>,
    children: Vec<AnyElement>,
}

open_props!(ConfirmDialog);

impl ConfirmDialog {
    pub fn new(id: impl Into<ElementId>, title: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            title: title.into(),
            description: None,
            trigger: None,
            opening: OpenProps::default(),
            danger: false,
            confirm_label: "Confirm".into(),
            cancel_label: "Cancel".into(),
            on_confirm: None,
            children: Vec::new(),
        }
    }

    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.description = Some(description.into());
        self
    }

    /// The button that opens the dialog.
    pub fn trigger(mut self, trigger: impl Into<Trigger>) -> Self {
        self.trigger = Some(trigger.into());
        self
    }

    /// The action destroys something. The confirm button is red, and the cancel button has the focus first.
    pub fn danger(mut self, danger: bool) -> Self {
        self.danger = danger;
        self
    }

    pub fn confirm_label(mut self, label: impl Into<SharedString>) -> Self {
        self.confirm_label = label.into();
        self
    }

    pub fn cancel_label(mut self, label: impl Into<SharedString>) -> Self {
        self.cancel_label = label.into();
        self
    }

    pub fn on_confirm(mut self, handler: impl Fn(&mut Window, &mut App) + 'static) -> Self {
        self.on_confirm = Some(Confirm::Now(Rc::new(handler)));
        self
    }

    /// The dialog stays open while the task runs. It shows the text of an error and stays open then too.
    pub fn on_confirm_async(
        mut self,
        handler: impl Fn(&mut Window, &mut App) -> Task<Result<(), SharedString>> + 'static,
    ) -> Self {
        self.on_confirm = Some(Confirm::Later(Rc::new(handler)));
        self
    }
}

impl ParentElement for ConfirmDialog {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

/// Runs the action and closes the dialog after it.
fn confirm(
    state: &Entity<OpenState>,
    run: &Entity<Run>,
    on_confirm: Option<&Confirm>,
    focus: &FocusHandle,
    window: &mut Window,
    cx: &mut App,
) {
    if run.read(cx).task.is_some() {
        return;
    }
    let task = match on_confirm {
        Some(Confirm::Later(handler)) => handler(window, cx),
        handler => {
            if let Some(Confirm::Now(handler)) = handler {
                handler(window, cx);
            }
            OpenState::set(state, false, window, cx);
            return;
        }
    };
    state.update(cx, |state, _| state.locked = true);
    run.update(cx, |run, cx| {
        run.error = None;
        let (state, focus) = (state.clone(), focus.clone());
        run.task = Some(cx.spawn_in(window, async move |run, cx| {
            let result = task.await;
            cx.update(|window, cx| {
                state.update(cx, |state, _| state.locked = false);
                let error = result.err();
                let failed = error.is_some();
                run.update(cx, |run, cx| {
                    run.task = None;
                    run.error = error;
                    cx.notify();
                })
                .ok();
                if failed {
                    focus.focus(window, cx);
                } else {
                    OpenState::set(&state, false, window, cx);
                }
            })
            .ok();
        }));
        cx.notify();
    });
}

impl RenderOnce for ConfirmDialog {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let state = OpenState::keyed(&self.id, self.opening, window, cx);
        let run = window.use_keyed_state((self.id.clone(), "run"), cx, |_, _| Run::default());
        let cancel_focus = keyed_focus(&self.id, "cancel-focus", window, cx);
        let confirm_focus = keyed_focus(&self.id, "confirm-focus", window, cx);
        let first = if self.danger {
            &cancel_focus
        } else {
            &confirm_focus
        };
        let (open, changed) = OpenState::sync(&state, first, window, cx);
        if changed {
            state.update(cx, |state, _| state.locked = false);
            run.update(cx, |run, _| *run = Run::default());
        }
        let pending = run.read(cx).task.is_some();
        let error = run.read(cx).error.clone();
        let trigger = self.trigger.map(|trigger| {
            trigger.render(
                &self.id,
                Opens {
                    popup: Some(HasPopup::Dialog),
                    open,
                    shortcut: None,
                    on_press: Rc::new(OpenState::toggle(&state)),
                },
            )
        });
        let layer = open.then(|| {
            let mut cancel = Button::new("cancel", self.cancel_label)
                .variant(ButtonVariant::Secondary)
                .disabled(pending)
                .on_click({
                    let state = state.clone();
                    move |_, window, cx| OpenState::dismiss(&state, window, cx)
                });
            let mut confirm = Button::new("confirm", self.confirm_label)
                .variant(if self.danger {
                    ButtonVariant::Danger
                } else {
                    ButtonVariant::Primary
                })
                .loading(pending)
                .on_click({
                    let (state, on_confirm) = (state.clone(), self.on_confirm);
                    let focus = confirm_focus.clone();
                    move |_, window, cx| {
                        confirm(&state, &run, on_confirm.as_ref(), &focus, window, cx);
                    }
                });
            cancel.look.focus = Some(cancel_focus);
            confirm.look.focus = Some(confirm_focus);
            let content = modal_content(
                ModalContent {
                    id: self.id.clone(),
                    title: self.title.clone(),
                    description: self.description.clone(),
                    close: None,
                    header_line: false,
                    children: self.children,
                    error,
                    footer: vec![cancel.into_any_element(), confirm.into_any_element()],
                },
                window,
                cx,
            );
            modal(
                Modal {
                    id: self.id.clone(),
                    label: self.title,
                    description: self.description,
                    state,
                    place: ModalPlace::Center,
                    size: (416., 768.),
                    alert: true,
                },
                content,
                window,
                cx,
            )
        });
        with_trigger(self.id, trigger, layer)
    }
}

/// A question for [`confirm_dialog`].
#[derive(Clone)]
pub struct ConfirmOptions {
    title: SharedString,
    description: Option<SharedString>,
    danger: bool,
    confirm_label: SharedString,
    cancel_label: SharedString,
}

impl ConfirmOptions {
    pub fn new(title: impl Into<SharedString>) -> Self {
        Self {
            title: title.into(),
            description: None,
            danger: false,
            confirm_label: "Confirm".into(),
            cancel_label: "Cancel".into(),
        }
    }

    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.description = Some(description.into());
        self
    }

    pub fn danger(mut self, danger: bool) -> Self {
        self.danger = danger;
        self
    }

    pub fn confirm_label(mut self, label: impl Into<SharedString>) -> Self {
        self.confirm_label = label.into();
        self
    }

    pub fn cancel_label(mut self, label: impl Into<SharedString>) -> Self {
        self.cancel_label = label.into();
        self
    }
}

struct Question {
    number: usize,
    options: ConfirmOptions,
    confirmed: bool,
    answer: Option<Answer>,
}

/// The questions of a window. They show one after another.
#[derive(Default)]
pub(crate) struct Questions {
    queue: VecDeque<Question>,
    number: usize,
}

impl Render for Questions {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        // An answered question renders closed once, so that the focus returns.
        let Some(first) = self.queue.front() else {
            return gpui::Empty.into_any_element();
        };
        let open = first.answer.is_some();
        let (number, options) = (first.number, first.options.clone());
        if !open {
            let questions = cx.entity();
            cx.defer(move |cx| {
                questions.update(cx, |this, cx| {
                    this.queue.pop_front();
                    cx.notify();
                });
            });
        }
        let (questions, closed) = (cx.entity(), cx.entity());
        ConfirmDialog {
            description: options.description,
            ..ConfirmDialog::new(("confirm", number), options.title)
        }
        .danger(options.danger)
        .confirm_label(options.confirm_label)
        .cancel_label(options.cancel_label)
        .open(open)
        .on_confirm(move |_, cx| {
            questions.update(cx, |this, _| {
                if let Some(first) = this.queue.front_mut() {
                    first.confirmed = true;
                }
            });
        })
        .on_open_change(move |_, window, cx| {
            let answer = closed.update(cx, |this, cx| {
                cx.notify();
                let first = this.queue.front_mut()?;
                Some((first.answer.take()?, first.confirmed))
            });
            if let Some((answer, confirmed)) = answer {
                answer(confirmed, window, cx);
            }
        })
        .into_any_element()
    }
}

/// Asks a question. Every way to close the dialog without the confirm button means no.
pub fn confirm_dialog(
    options: ConfirmOptions,
    window: &mut Window,
    cx: &mut App,
    on_answer: impl FnOnce(bool, &mut Window, &mut App) + 'static,
) {
    let Some(surface) = base::Root::read(window, cx).plugin::<Surface>() else {
        return;
    };
    surface.read(cx).questions.clone().update(cx, |this, cx| {
        this.number += 1;
        this.queue.push_back(Question {
            number: this.number,
            options,
            confirmed: false,
            answer: Some(Box::new(on_answer)),
        });
        cx.notify();
    });
}
