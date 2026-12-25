use std::time::Duration;

use cofob_design_system::Toast;
use gpui::{Context, SharedString, Task};

use super::Store;
use crate::{
    server::{Result, Server},
    types::{Access, Backup, Deployment, Id, Incident, Member, Notification, Service},
};

/// Data from the server. After a failed reload, `data` keeps the old value.
pub struct Resource<T> {
    pub data: Option<T>,
    pub loading: bool,
    pub error: Option<SharedString>,
    /// Number of local changes. A reload that started before a change has old data.
    changes: usize,
}

impl<T> Default for Resource<T> {
    fn default() -> Self {
        Self {
            data: None,
            loading: false,
            error: None,
            changes: 0,
        }
    }
}

impl<T> Resource<Vec<T>> {
    pub fn items(&self) -> &[T] {
        self.data.as_deref().unwrap_or_default()
    }
}

/// Data that the app loads as a whole.
pub trait Data: Clone + 'static {
    fn resource(store: &mut Store) -> &mut Resource<Self>;
    fn read(server: &Server) -> Self;
}

/// A part of the data with its own identifier.
pub trait Item: Clone + 'static {
    fn id(&self) -> &Id;
}

macro_rules! data {
    ($($type:ty: $field:ident),+ $(,)?) => {
        $(impl Data for $type {
            fn resource(store: &mut Store) -> &mut Resource<Self> {
                &mut store.$field
            }

            fn read(server: &Server) -> Self {
                server.db.$field.clone()
            }
        })+
    };
}

macro_rules! items {
    ($($type:ty),+ $(,)?) => {
        $(impl Item for $type {
            fn id(&self) -> &Id {
                &self.id
            }
        })+
    };
}

data! {
    Vec<Service>: services,
    Vec<Deployment>: deployments,
    Vec<Member>: members,
    Access: access,
    Vec<Backup>: backups,
    Vec<Incident>: incidents,
    Vec<Notification>: notifications,
}
items!(Service, Deployment, Member, Backup, Incident, Notification);

/// The texts of a removal that a person can undo.
pub struct Removal {
    pub title: String,
    pub description: Option<&'static str>,
    pub failure: String,
}

impl Store {
    pub fn load<T: Data>(&mut self, cx: &mut Context<Self>) {
        let resource = T::resource(self);
        resource.loading = true;
        let before = resource.changes;
        cx.notify();
        let request = self.request(cx, |server, _| Ok(T::read(server)));
        cx.spawn(async move |this, cx| {
            let result = request.await;
            this.update(cx, |this, cx| {
                let resource = T::resource(this);
                if result.is_ok() && resource.changes != before {
                    return this.load::<T>(cx);
                }
                resource.loading = false;
                match result {
                    Ok(data) => {
                        resource.data = Some(data);
                        resource.error = None;
                    }
                    Err(error) => resource.error = Some(error.message),
                }
                cx.notify();
            })
            .ok();
        })
        .detach();
    }

    fn set_items<T: Item>(&mut self, cx: &mut Context<Self>, change: impl FnOnce(&mut Vec<T>))
    where
        Vec<T>: Data,
    {
        let resource = Vec::<T>::resource(self);
        resource.changes += 1;
        change(resource.data.get_or_insert_default());
        cx.notify();
    }

    /// Adds items, or replaces the items with the same identifier.
    pub fn put_items<T: Item>(&mut self, items: Vec<T>, cx: &mut Context<Self>)
    where
        Vec<T>: Data,
    {
        self.set_items(cx, |current: &mut Vec<T>| {
            current.retain(|known| !items.iter().any(|item| item.id() == known.id()));
            current.extend(items);
        });
    }

    pub fn remove_items<T: Item>(&mut self, ids: &[Id], cx: &mut Context<Self>)
    where
        Vec<T>: Data,
    {
        self.set_items(cx, |items: &mut Vec<T>| {
            items.retain(|item| !ids.contains(item.id()))
        });
    }

    /// Shows new items at once and sends the change. If the request fails, only these items go back to their old
    /// values. Returns false after a failure.
    pub fn change_items<T: Item>(
        &mut self,
        items: Vec<T>,
        failure: String,
        cx: &mut Context<Self>,
        request: impl FnOnce(&mut Server) -> Result<()> + 'static,
    ) -> Task<bool>
    where
        Vec<T>: Data,
    {
        let current = Vec::<T>::resource(self).items().iter();
        let before = current.filter(|known| items.iter().any(|item| item.id() == known.id()));
        let before = before.cloned().collect();
        self.put_items(items, cx);
        self.send(before, failure, cx, request)
    }

    fn send<T: Item>(
        &mut self,
        before: Vec<T>,
        failure: String,
        cx: &mut Context<Self>,
        request: impl FnOnce(&mut Server) -> Result<()> + 'static,
    ) -> Task<bool>
    where
        Vec<T>: Data,
    {
        let request = self.request(cx, |server, _| request(server));
        cx.spawn(async move |this, cx| {
            let result = request.await;
            this.update(cx, |this, cx| match result {
                Ok(()) => {
                    Vec::<T>::resource(this).changes += 1;
                    true
                }
                Err(error) => {
                    this.put_items(before, cx);
                    this.show_error(failure, error, cx);
                    false
                }
            })
            .unwrap_or(false)
        })
    }

    /// Removes items and shows a message with an undo button for ten seconds.
    pub fn remove_with_undo<T: Item>(
        &mut self,
        ids: Vec<Id>,
        texts: Removal,
        cx: &mut Context<Self>,
        remove: impl FnOnce(&mut Server, &[Id]) -> Result<()> + 'static,
        list: fn(&mut Server) -> &mut Vec<T>,
    ) where
        Vec<T>: Data,
    {
        let items = Vec::<T>::resource(self).items().iter();
        let removed: Vec<T> = items
            .filter(|item| ids.contains(item.id()))
            .cloned()
            .collect();
        self.remove_items::<T>(&ids, cx);
        let sent = self.send(removed.clone(), texts.failure, cx, move |server| {
            remove(server, &ids)
        });
        cx.spawn(async move |this, cx| {
            if !sent.await {
                return;
            }
            let store = this.clone();
            let mut toast = Toast::new(texts.title)
                .duration(Duration::from_secs(10))
                .action("Undo", move |_, cx| {
                    let removed = removed.clone();
                    store
                        .update(cx, |this, cx| this.undo(removed, list, cx))
                        .ok();
                });
            if let Some(description) = texts.description {
                toast = toast.description(description);
            }
            this.update(cx, |this, cx| this.show_toast(toast, cx)).ok();
        })
        .detach();
    }

    fn undo<T: Item>(
        &mut self,
        removed: Vec<T>,
        list: fn(&mut Server) -> &mut Vec<T>,
        cx: &mut Context<Self>,
    ) where
        Vec<T>: Data,
    {
        self.put_items(removed.clone(), cx);
        let items = removed.clone();
        let request = self.request(cx, move |server, _| {
            list(server).extend(items);
            Ok(())
        });
        cx.spawn(async move |this, cx| {
            let result = request.await;
            this.update(cx, |this, cx| match result {
                Ok(()) => Vec::<T>::resource(this).changes += 1,
                Err(error) => {
                    let ids: Vec<Id> = removed.iter().map(|item| item.id().clone()).collect();
                    this.remove_items::<T>(&ids, cx);
                    this.show_error("Undo failed", error, cx);
                }
            })
            .ok();
        })
        .detach();
    }

    pub fn change_access(&mut self, access: Access, cx: &mut Context<Self>) {
        self.access.changes += 1;
        let before = self.access.data.replace(access.clone());
        cx.notify();
        let request = self.request(cx, move |server, _| {
            server.set_access(access);
            Ok(())
        });
        cx.spawn(async move |this, cx| {
            if let Err(error) = request.await {
                this.update(cx, |this, cx| {
                    this.access.data = before;
                    this.show_error("The access did not change", error, cx);
                    cx.notify();
                })
                .ok();
            }
        })
        .detach();
    }
}
