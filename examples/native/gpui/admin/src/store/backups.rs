use std::time::Duration;

use cofob_design_system::Toast;
use gpui::{App, Task};

use super::{Store, resource::Removal};
use crate::{
    router::{self, Route},
    server::{ApiError, Result},
    types::{Backup, BackupKind, Id, Notification, Service},
};

const POLL_INTERVAL: Duration = Duration::from_millis(400);
/// The time for each tenth of an upload.
const PART_DELAY: Duration = Duration::from_millis(120);

impl Store {
    pub fn create_backup(service: Id, cx: &mut App) {
        Self::change(cx, |store, cx| {
            let id = service.clone();
            let request = store.request(cx, move |server, _| {
                Ok(server.create_backup(&id, BackupKind::Manual, None))
            });
            let task = cx.spawn(async move |this, cx| {
                let backup = request.await?;
                this.update(cx, |this, cx| this.put_items(vec![backup], cx))
                    .ok();
                Ok(())
            });
            let route = Route::new("/backups").with("service", &service);
            let done = Toast::new(format!("Backup of {service} created"));
            let done = done.action("Open", move |_, cx| router::open(route.clone(), cx));
            store.follow(
                task,
                Toast::new(format!("Backing up {service}")),
                done,
                Toast::new(format!("No backup of {service}")),
                cx,
            );
        });
    }

    /// Uploads a file in parts and reports the percentage.
    pub fn import_backup(
        service: Id,
        size: u64,
        cx: &mut App,
        on_progress: impl Fn(u32, &mut App) + 'static,
    ) -> Task<Result<()>> {
        Self::change(cx, |_, cx| {
            cx.spawn(async move |this, cx| {
                for progress in (0..100).step_by(10) {
                    cx.background_executor().timer(PART_DELAY).await;
                    let failing = this.read_with(cx, |this, _| this.settings.failing);
                    if progress >= 40 && failing.unwrap_or(true) {
                        return Err(ApiError::new("The connection was lost at 40%."));
                    }
                    cx.update(|cx| on_progress(progress, cx));
                }
                let request = this.update(cx, |this, cx| {
                    this.request(cx, move |server, _| {
                        Ok(server.create_backup(&service, BackupKind::Imported, Some(size)))
                    })
                });
                let Ok(request) = request else {
                    return Ok(());
                };
                let backup = request.await?;
                this.update(cx, |this, cx| this.put_items(vec![backup], cx))
                    .ok();
                cx.update(|cx| on_progress(100, cx));
                Ok(())
            })
        })
    }

    /// Returns when the server accepts the restore. A message shows the result later.
    pub fn start_restore(id: Id, target: Id, cx: &mut App) -> Task<Result<()>> {
        Self::change(cx, |store, cx| {
            let (backup, service) = (id.clone(), target.clone());
            let request = store.request(cx, move |server, cx| {
                server.start_restore(&backup, &service, cx)
            });
            cx.spawn(async move |this, cx| {
                let started = request.await?;
                this.update(cx, |this, cx| {
                    this.put_items(vec![started], cx);
                    this.load::<Vec<Service>>(cx);
                    let end = Self::follow_restore(id, cx);
                    this.follow(
                        end,
                        Toast::new(format!("Restoring {target}")),
                        Toast::new(format!("{target} restored")),
                        Toast::new(format!("{target} was not restored")),
                        cx,
                    );
                })
                .ok();
                Ok(())
            })
        })
    }

    fn follow_restore(id: Id, cx: &mut gpui::Context<Self>) -> Task<Result<()>> {
        cx.spawn(async move |this, cx| {
            let mut runs = true;
            while runs {
                cx.background_executor().timer(POLL_INTERVAL).await;
                let id = id.clone();
                let request = this.update(cx, |this, cx| {
                    this.request(cx, move |server, _| server.backup(&id))
                });
                let Ok(request) = request else {
                    break;
                };
                // The restore continues without the app. The next request can succeed.
                if let Ok(backup) = request.await {
                    runs = backup.restore.is_some();
                    this.update(cx, |this, cx| this.put_items(vec![backup], cx))
                        .ok();
                }
            }
            this.update(cx, |this, cx| {
                this.load::<Vec<Service>>(cx);
                this.load::<Vec<Notification>>(cx);
            })
            .ok();
            Ok(())
        })
    }

    pub fn delete_backup(backup: &Backup, cx: &mut App) {
        let texts = Removal {
            title: format!("Backup of {} deleted", backup.service_id),
            description: None,
            failure: "The backup was not deleted".into(),
        };
        let ids = vec![backup.id.clone()];
        Self::change(cx, |store, cx| {
            store.remove_with_undo(
                ids,
                texts,
                cx,
                |server, ids| {
                    ids.iter().for_each(|id| server.delete_backup(id));
                    Ok(())
                },
                |server| &mut server.db.backups,
            );
        });
    }
}
