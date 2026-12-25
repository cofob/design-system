use cofob_design_system::{
    Alert, Button, ButtonVariant, Dialog, Form, TextEvent, TextField, TextFieldState, Tone,
};
use gpui::{Context, Entity, IntoElement, ParentElement as _, Render, SharedString, Window};

use crate::{pages::text_field, router, store::Store, types::Id};

/// The person types the name, because this action has no undo.
pub struct DeleteDialog {
    service: Id,
    open: bool,
    name: Entity<TextFieldState>,
    pending: bool,
    error: Option<SharedString>,
}

impl DeleteDialog {
    pub fn new(service: Id, window: &mut Window, cx: &mut Context<Self>) -> Self {
        let name = text_field("", window, cx);
        cx.subscribe(&name, |_, _, event, cx| {
            if matches!(event, TextEvent::Change) {
                cx.notify();
            }
        })
        .detach();
        Self {
            service,
            open: false,
            name,
            pending: false,
            error: None,
        }
    }

    fn set_open(&mut self, open: bool, window: &mut Window, cx: &mut Context<Self>) {
        self.open = open;
        self.error = None;
        self.name
            .update(cx, |name, cx| name.set_value("", window, cx));
        cx.notify();
    }

    fn matches(&self, cx: &Context<Self>) -> bool {
        self.name.read(cx).value(cx).trim() == self.service.as_ref()
    }

    fn submit(&mut self, cx: &mut Context<Self>) {
        if self.pending || !self.matches(cx) {
            return;
        }
        self.pending = true;
        cx.notify();
        let deleted = Store::delete_service_with_backups(self.service.clone(), cx);
        cx.spawn(async move |this, cx| {
            let result = deleted.await;
            this.update(cx, |this, cx| {
                this.pending = false;
                match result {
                    Ok(()) => {
                        this.open = false;
                        router::open("/services", cx);
                    }
                    Err(error) => this.error = Some(error.message),
                }
                cx.notify();
            })
            .ok();
        })
        .detach();
    }
}

impl Render for DeleteDialog {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let (change, submit) = (cx.weak_entity(), cx.weak_entity());
        let error = self.error.clone().map(|error| {
            let alert = Alert::new("error").tone(Tone::Danger);
            alert.title("The service was not deleted").text(error)
        });
        let cancel = Button::new("cancel", "Cancel")
            .variant(ButtonVariant::Secondary)
            .on_click(cx.listener(|this, _, window, cx| this.set_open(false, window, cx)));
        let delete = Button::new("delete", "Delete")
            .variant(ButtonVariant::Danger)
            .disabled(!self.matches(cx))
            .loading(self.pending)
            .on_click(cx.listener(|this, _, _, cx| this.submit(cx)));
        let service = &self.service;
        Dialog::new(
            "delete-service",
            format!("Delete {service} and its backups?"),
        )
        .description("You cannot undo this action.")
        .trigger(Button::new("open", "Delete service").variant(ButtonVariant::Danger))
        .open(self.open)
        .on_open_change(move |open, window, cx| {
            change
                .update(cx, |this, cx| this.set_open(open, window, cx))
                .ok();
        })
        .footer(cancel)
        .footer(delete)
        .child(
            Form::new("delete-form")
                .pending(self.pending)
                .on_submit(move |_, cx| {
                    submit.update(cx, |this, cx| this.submit(cx)).ok();
                })
                .children(error)
                .child(TextField::new(&self.name).label(format!("Type {service} to continue"))),
        )
    }
}
