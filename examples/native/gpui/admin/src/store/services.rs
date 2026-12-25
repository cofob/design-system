use cofob_design_system::{Toast, Tone};
use gpui::{App, Context, Task};

use super::{Store, resource::Removal};
use crate::{
    server::Result,
    types::{Backup, Id, NewService, Service, ServiceSettings, ServiceStatus},
};

pub fn count_services(count: usize) -> String {
    let word = if count == 1 { "service" } else { "services" };
    format!("{count} {word}")
}

fn name_services(ids: &[Id]) -> String {
    match ids {
        [id] => id.to_string(),
        _ => count_services(ids.len()),
    }
}

impl Store {
    pub fn service(&self, id: &str) -> Option<&Service> {
        self.services
            .items()
            .iter()
            .find(|service| service.id == id)
    }

    pub fn create_service(input: NewService, cx: &mut App) -> Task<Result<()>> {
        Self::change(cx, |store, cx| {
            let request = store.request(cx, move |server, _| server.create_service(&input));
            store.put_answer(request, cx)
        })
    }

    pub fn save_settings_of(id: Id, settings: ServiceSettings, cx: &mut App) -> Task<Result<()>> {
        Self::change(cx, |store, cx| {
            let request = store.request(cx, move |server, _| server.update_service(&id, settings));
            store.put_answer(request, cx)
        })
    }

    /// Puts the service that the server returns into the store.
    fn put_answer(
        &self,
        request: Task<Result<Service>>,
        cx: &mut Context<Self>,
    ) -> Task<Result<()>> {
        cx.spawn(async move |this, cx| {
            let service = request.await?;
            this.update(cx, |this, cx| this.put_items(vec![service], cx))
                .ok();
            Ok(())
        })
    }

    pub fn set_services_running(ids: Vec<Id>, running: bool, cx: &mut App) {
        let status = if running {
            ServiceStatus::Running
        } else {
            ServiceStatus::Stopped
        };
        let name = name_services(&ids);
        let failure = format!("{name} did not {}", if running { "start" } else { "stop" });
        Self::change(cx, |store, cx| {
            let services = store
                .services
                .items()
                .iter()
                .filter(|service| ids.contains(&service.id));
            let services = services
                .cloned()
                .map(|service| Service { status, ..service })
                .collect();
            let sent = store.change_items(services, failure, cx, move |server| {
                server.set_service_status(&ids, status)
            });
            cx.spawn(async move |this, cx| {
                if sent.await {
                    let title = format!("{name} {}", if running { "started" } else { "stopped" });
                    let toast = Toast::new(title).tone(Tone::Success);
                    this.update(cx, |this, cx| this.show_toast(toast, cx)).ok();
                }
            })
            .detach();
        });
    }

    pub fn restart_services(ids: Vec<Id>, cx: &mut App) {
        let name = name_services(&ids);
        Self::change(cx, |store, cx| {
            let request = store.request(cx, move |server, _| {
                server.set_service_status(&ids, ServiceStatus::Running)
            });
            store.follow(
                request,
                Toast::new(format!("Restarting {name}")),
                Toast::new(format!("{name} restarted")),
                Toast::new(format!("{name} did not restart")),
                cx,
            );
        });
    }

    pub fn delete_services(ids: Vec<Id>, cx: &mut App) {
        let name = name_services(&ids);
        let texts = Removal {
            title: format!("{name} deleted"),
            description: Some("The backups stay."),
            failure: format!("{name} was not deleted"),
        };
        Self::change(cx, |store, cx| {
            store.remove_with_undo(
                ids,
                texts,
                cx,
                |server, ids| {
                    server.delete_services(ids);
                    Ok(())
                },
                |server| &mut server.db.services,
            );
        });
    }

    pub fn delete_service_with_backups(id: Id, cx: &mut App) -> Task<Result<()>> {
        Self::change(cx, |store, cx| {
            let service = id.clone();
            let request = store.request(cx, move |server, _| {
                server.delete_service_with_backups(&service);
                Ok(())
            });
            cx.spawn(async move |this, cx| {
                request.await?;
                this.update(cx, |this, cx| {
                    let backups = this.backups.items().iter();
                    let backups = backups.filter(|backup| backup.service_id == id);
                    let backups: Vec<Id> = backups.map(|backup| backup.id.clone()).collect();
                    this.remove_items::<Backup>(&backups, cx);
                    this.show_toast(Toast::new(format!("{id} and its backups deleted")), cx);
                    this.remove_items::<Service>(&[id], cx);
                })
                .ok();
                Ok(())
            })
        })
    }
}
