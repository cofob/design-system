use cofob_design_system::{Button, ButtonVariant, Dialog, Form, Toast};
use gpui::{
    App, AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render, Window,
};

use super::fields::TaskFields;
use crate::{
    router::{self, Route, Router},
    store::Workspace,
    types::{Area, Status, Task, YOU},
};

/// Opens with the address `/tasks?new=1`. Each time, the form starts empty.
pub struct NewTask {
    open: bool,
    fields: Entity<TaskFields>,
}

fn is_open(cx: &App) -> bool {
    !router::current(cx).get("new").is_empty()
}

fn close(cx: &mut App) {
    router::open(router::current(cx).with("new", ""), cx);
}

fn empty() -> Task {
    Task {
        id: "".into(),
        title: "".into(),
        description: "".into(),
        status: Status::Todo,
        area: Area::Hardware,
        people: vec![YOU.into()],
        due: "".into(),
        steps: Vec::new(),
    }
}

impl NewTask {
    pub fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        cx.observe_in(&Router::global(cx), window, |this, _, window, cx| {
            let open = is_open(cx);
            if open && !this.open {
                this.fields = cx.new(|cx| TaskFields::new(&empty(), window, cx));
            }
            this.open = open;
            cx.notify();
        })
        .detach();
        Self {
            open: is_open(cx),
            fields: cx.new(|cx| TaskFields::new(&empty(), window, cx)),
        }
    }

    fn submit(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        let fields = self.fields.clone();
        if !fields.read(cx).has_title(cx) {
            fields.update(cx, |fields, cx| {
                fields.checked = true;
                fields.title.update(cx, |title, cx| title.focus(window, cx));
                cx.notify();
            });
            return;
        }
        let mut task = empty();
        fields.read(cx).apply(&mut task, cx);
        let id = Workspace::change(cx, |workspace, _| workspace.add_task(task));
        close(cx);
        let toast = Toast::new("Task added");
        let toast = toast.action("Open", move |_, cx| router::open(Route::task(&id), cx));
        Workspace::toast(toast, cx);
    }
}

impl Render for NewTask {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let this = cx.weak_entity();
        let form = Form::new("new-task")
            .on_submit(move |window, cx| {
                this.update(cx, |this, cx| this.submit(window, cx)).ok();
            })
            .child(self.fields.clone());
        let cancel = Button::new("cancel", "Cancel")
            .variant(ButtonVariant::Secondary)
            .on_click(|_, _, cx| close(cx));
        let add = Button::new("add", "Add")
            .on_click(cx.listener(|this, _, window, cx| this.submit(window, cx)));
        Dialog::new("new-task-dialog", "New task")
            .open(self.open)
            .on_open_change(|open, _, cx| {
                if !open {
                    close(cx);
                }
            })
            .footer(cancel)
            .footer(add)
            .child(form)
    }
}
