use cofob_design_system::{
    Alert, Button, ButtonVariant, Choice, Combobox, ComboboxEvent, ComboboxState, Dialog, Stack,
    Tone,
};
use gpui::{
    AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render, SharedString, Window,
};

use super::service_options;
use crate::{
    format,
    store::Store,
    types::{Backup, Service, ServiceType},
};

/// Restores a backup to its own service or to another one.
pub struct RestoreDialog {
    backup: Option<Backup>,
    open: bool,
    target: Entity<ComboboxState>,
    pending: bool,
    error: Option<SharedString>,
}

impl RestoreDialog {
    pub fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        let target = cx.new(|cx| ComboboxState::new(window, cx));
        cx.subscribe(&target, |_, _, event, cx| {
            if matches!(event, ComboboxEvent::Value) {
                cx.notify();
            }
        })
        .detach();
        Self {
            backup: None,
            open: false,
            target,
            pending: false,
            error: None,
        }
    }

    pub fn show(&mut self, backup: Backup, window: &mut Window, cx: &mut Context<Self>) {
        let services = Store::get(cx).services.items();
        let services: Vec<Service> = services
            .iter()
            .filter(|service| service.kind == ServiceType::Web)
            .cloned()
            .collect();
        let options = service_options(&services, |service| service.region.name().into());
        // The service of the backup is the first choice, if it still exists.
        let known = |choice: &Choice| *choice.value() == backup.service_id;
        let first = options.iter().any(known).then(|| backup.service_id.clone());
        self.target.update(cx, |target, cx| {
            target.set_options(options, window, cx);
            target.set_value(first, window, cx);
        });
        self.backup = Some(backup);
        self.open = true;
        self.error = None;
        cx.notify();
    }

    fn close(&mut self, cx: &mut Context<Self>) {
        self.open = false;
        cx.notify();
    }

    fn restore(&mut self, cx: &mut Context<Self>) {
        let target = self.target.read(cx).value().first().cloned();
        let (Some(backup), Some(target)) = (&self.backup, target) else {
            return;
        };
        let started = Store::start_restore(backup.id.clone(), target, cx);
        self.pending = true;
        self.error = None;
        cx.notify();
        cx.spawn(async move |this, cx| {
            let result = started.await;
            this.update(cx, |this, cx| {
                this.pending = false;
                match result {
                    Ok(()) => this.open = false,
                    Err(error) => this.error = Some(error.message),
                }
                cx.notify();
            })
            .ok();
        })
        .detach();
    }
}

impl Render for RestoreDialog {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let target = self.target.read(cx).value().first().cloned();
        let (title, description) = match &self.backup {
            Some(backup) => {
                let time = Store::get(cx).format().date_time(backup.created_at);
                (
                    format!("Restore the backup of {}", backup.service_id),
                    format!("{time}, {}", format::bytes(backup.size)),
                )
            }
            None => Default::default(),
        };
        let error = self.error.clone().map(|error| {
            let alert = Alert::new("error").tone(Tone::Danger);
            alert.title("The restore did not start").text(error)
        });
        let warning = target.as_ref().map(|target| {
            Alert::new("warning")
                .tone(Tone::Warning)
                .title(format!("All data of {target} is replaced"))
                .text("The service stops during the restore.")
        });
        let this = cx.weak_entity();
        let cancel = Button::new("cancel", "Cancel")
            .variant(ButtonVariant::Secondary)
            .on_click(cx.listener(|this, _, _, cx| this.close(cx)));
        let restore = Button::new("restore", "Restore")
            .variant(ButtonVariant::Danger)
            .disabled(target.is_none())
            .loading(self.pending)
            .on_click(cx.listener(|this, _, _, cx| this.restore(cx)));
        Dialog::new("restore-dialog", title)
            .description(description)
            .open(self.open)
            .on_open_change(move |open, _, cx| {
                if !open {
                    this.update(cx, Self::close).ok();
                }
            })
            .footer(cancel)
            .footer(restore)
            .child(
                Stack::new()
                    .children(error)
                    .child(Combobox::new(&self.target).label("Restore to"))
                    .children(warning),
            )
    }
}
