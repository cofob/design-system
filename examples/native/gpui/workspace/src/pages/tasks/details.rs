use cofob_design_system::{
    Align, Button, ButtonVariant, Checkbox, Form, Gap, Icon, IconButton, IconButtonSize, Inline,
    Progress, Stack, TextField, TextFieldState,
};
use gpui::{
    AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render, Styled as _, Window,
    div,
};

use super::{fields::TaskFields, open};
use crate::{
    components::SidePanel,
    icons,
    pages::text_field,
    store::Workspace,
    types::{Id, Status, Step, Task},
};

/// A task in the panel. Each change is saved at once.
pub struct TaskDetails {
    pub id: Id,
    fields: Entity<TaskFields>,
    step: Entity<TextFieldState>,
}

impl TaskDetails {
    pub fn new(task: &Task, window: &mut Window, cx: &mut Context<Self>) -> Self {
        let fields = cx.new(|cx| {
            let mut fields = TaskFields::new(task, window, cx);
            fields.checked = true;
            fields
        });
        cx.subscribe(&fields, |this, fields, _, cx| {
            let id = this.id.clone();
            let mut changed = Workspace::get(cx).task(&id).cloned();
            if let Some(task) = &mut changed {
                fields.read(cx).apply(task, cx);
            }
            if let Some(changed) = changed {
                Workspace::change(cx, |workspace, _| {
                    workspace.update_task(&id, |task| *task = changed);
                });
            }
        })
        .detach();
        cx.observe(&Workspace::global(cx), |this, workspace, cx| {
            let status = workspace.read(cx).task(&this.id).map(|task| task.status);
            if let Some(status) = status {
                this.fields
                    .update(cx, |fields, cx| fields.set_status(status, cx));
            }
            cx.notify();
        })
        .detach();
        Self {
            id: task.id.clone(),
            fields,
            step: text_field("", window, cx),
        }
    }

    fn add_step(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        let text = self.step.read(cx).value(cx).trim().to_string();
        if !text.is_empty() {
            Workspace::change(cx, |workspace, _| workspace.add_step(&self.id, text));
            self.step
                .update(cx, |field, cx| field.set_value("", window, cx));
        }
    }

    fn step(&self, step: &Step) -> Inline {
        let (task, id) = (self.id.clone(), step.id.clone());
        let done = Checkbox::new(format!("done {id}"), step.text.clone())
            .checked(step.done)
            .on_checked_change(move |done, _, cx| {
                Workspace::change(cx, |workspace, _| {
                    workspace.update_task(&task, |task| {
                        if let Some(step) = task.steps.iter_mut().find(|step| step.id == id) {
                            step.done = done;
                        }
                    });
                });
            });
        let (task, id) = (self.id.clone(), step.id.clone());
        let remove = IconButton::new(format!("remove {id}"), format!("Remove {}", step.text))
            .icon(Icon::new(icons::X))
            .variant(ButtonVariant::Ghost)
            .size(IconButtonSize::Sm)
            .on_click(move |_, _, cx| {
                Workspace::change(cx, |workspace, _| {
                    workspace.update_task(&task, |task| task.steps.retain(|step| step.id != id));
                });
            });
        Inline::new()
            .gap(Gap::Sm)
            .wrap(false)
            .child(div().flex_1().min_w_0().child(done))
            .child(remove)
    }

    fn steps(&self, task: &Task, cx: &mut Context<Self>) -> Stack {
        let (done, count) = task.progress();
        let progress = (count > 0).then(|| {
            Progress::new("steps", "Steps")
                .value(done as f64)
                .max(count as f64)
                .value_label(format!("{done} of {count}"))
                .show_label(true)
                .show_value(true)
        });
        let this = cx.weak_entity();
        let add = Button::new("add-step", "Add")
            .variant(ButtonVariant::Secondary)
            .on_click(cx.listener(|this, _, window, cx| this.add_step(window, cx)));
        let field = TextField::new(&self.step).label("New step");
        let form = Form::new("new-step")
            .on_submit(move |window, cx| {
                this.update(cx, |this, cx| this.add_step(window, cx)).ok();
            })
            .child(
                Inline::new()
                    .gap(Gap::Sm)
                    .align(Align::End)
                    .wrap(false)
                    .child(div().flex_1().min_w_0().child(field))
                    .child(add),
            );
        Stack::new()
            .gap(Gap::Sm)
            .children(progress)
            .children(task.steps.iter().map(|step| self.step(step)))
            .child(form)
    }
}

impl Render for TaskDetails {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let Some(task) = Workspace::get(cx).task(&self.id).cloned() else {
            return div().into_any_element();
        };
        let id = self.id.clone();
        let delete = Button::new("delete", "Delete")
            .variant(ButtonVariant::Ghost)
            .start_icon(Icon::new(icons::TRASH_2))
            .on_click(move |_, _, cx| {
                open("", cx);
                Workspace::delete_task(&id, cx);
            });
        let done = task.status == Status::Done;
        let (label, variant, next) = if done {
            ("Open again", ButtonVariant::Secondary, Status::Todo)
        } else {
            ("Mark as done", ButtonVariant::Primary, Status::Done)
        };
        let id = self.id.clone();
        let finish = Button::new("finish", label)
            .variant(variant)
            .on_click(move |_, _, cx| {
                Workspace::change(cx, |workspace, _| workspace.move_task(&id, next, None));
            });
        SidePanel::new("Task", |_, cx| open("", cx))
            .footer(delete)
            .footer(finish)
            .child(
                Stack::new()
                    .gap(Gap::Lg)
                    .child(self.fields.clone())
                    .child(self.steps(&task, cx)),
            )
            .into_any_element()
    }
}
