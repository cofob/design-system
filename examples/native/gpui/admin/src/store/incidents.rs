use gpui::App;

use super::Store;
use crate::types::{Incident, IncidentStatus, Notification};

impl Store {
    pub fn set_incident_status(
        incident: &Incident,
        status: IncidentStatus,
        text: &str,
        cx: &mut App,
    ) {
        let mut incident = incident.clone();
        incident.status = status;
        let text = text.to_string().into();
        Self::change(cx, |store, cx| {
            incident.updates.push((store.clock.now(), text));
            let failure = "The incident did not change".into();
            store
                .change_items(vec![incident.clone()], failure, cx, move |server| {
                    server.update_incident(&incident);
                    Ok(())
                })
                .detach();
        });
    }

    /// The notifications that the person wants to see, from the newest to the oldest one.
    pub fn visible_notifications(&self) -> Vec<&Notification> {
        let kinds = &self.settings.notifications;
        let all = self.notifications.items().iter();
        let mut visible: Vec<_> = all.filter(|item| kinds.contains(&item.kind)).collect();
        visible.sort_by_key(|item| std::cmp::Reverse(item.created_at));
        visible
    }

    pub fn mark_notifications_read(cx: &mut App) {
        let visible = Self::get(cx).visible_notifications().into_iter();
        let unread = visible.filter(|item| !item.read).cloned();
        let unread: Vec<_> = unread
            .map(|item| Notification { read: true, ..item })
            .collect();
        if unread.is_empty() {
            return;
        }
        let ids: Vec<_> = unread.iter().map(|item| item.id.clone()).collect();
        let failure = "The notifications did not change".into();
        Self::change(cx, |store, cx| {
            store
                .change_items(unread, failure, cx, move |server| {
                    server.mark_read(&ids);
                    Ok(())
                })
                .detach();
        });
    }
}
