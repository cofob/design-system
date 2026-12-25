//! The data of the app: copies of the data of the server, and the settings.
//!
//! All changes go through `Store::change`. The modules with the names of the data have the actions.

mod backups;
mod deployments;
mod incidents;
mod members;
mod resource;
mod services;
pub mod settings;

use std::{path::PathBuf, time::Duration};

use cofob_design_system::{Theme, Toast, ToastProvider, Tone};
use gpui::{App, AppContext as _, Context, Entity, Global, SharedString, Task};
use jiff::tz::TimeZone;

use self::settings::{Found, Settings};
pub use self::{
    deployments::deployment_path,
    resource::{Data, Resource},
    services::count_services,
};
use crate::{
    format::Format,
    server::{ApiError, Clock, Result, Server},
    types::{Access, Backup, Deployment, Incident, Member, Notification, Service},
};

/// What the app takes from the system. The tests have a fixed time and no folder.
#[derive(Clone, Default)]
pub struct Options {
    pub clock: Clock,
    /// The settings are here. Without a folder, nothing stays.
    pub folder: Option<PathBuf>,
    /// The first settings, if the folder has none.
    pub settings: Settings,
}

impl Options {
    pub fn system() -> Self {
        Self {
            folder: settings::config_folder(),
            ..Self::default()
        }
    }
}

pub struct Store {
    pub clock: Clock,
    folder: Option<PathBuf>,
    pub settings: Settings,
    pub toasts: Entity<ToastProvider>,
    server: Entity<Server>,
    pub services: Resource<Vec<Service>>,
    pub deployments: Resource<Vec<Deployment>>,
    pub members: Resource<Vec<Member>>,
    pub access: Resource<Access>,
    pub backups: Resource<Vec<Backup>>,
    pub incidents: Resource<Vec<Incident>>,
    pub notifications: Resource<Vec<Notification>>,
}

struct Shared(Entity<Store>);

impl Global for Shared {}

impl Store {
    /// Reads the settings, loads the data, and makes both available in the whole app.
    pub fn start(options: Options, cx: &mut App) {
        let folder = options.folder.as_deref();
        let found = folder.map_or(Found::Nothing, settings::read);
        let toast = unreadable(&found);
        let (folder, settings) = match found {
            Found::Saved(settings) => (options.folder, *settings),
            // A save would replace the file.
            Found::Blocked(_) => (None, options.settings),
            Found::Nothing | Found::Kept(_) => (options.folder, options.settings),
        };
        let server = cx.new(|_| Server::new(options.clock));
        let toasts = cx.new(|_| ToastProvider::new());
        let store = cx.new(|_| Self {
            clock: options.clock,
            folder,
            settings,
            toasts,
            server,
            services: Resource::default(),
            deployments: Resource::default(),
            members: Resource::default(),
            access: Resource::default(),
            backups: Resource::default(),
            incidents: Resource::default(),
            notifications: Resource::default(),
        });
        cx.set_global(Shared(store.clone()));
        store.update(cx, |store, cx| {
            store.apply_settings(cx);
            if let Some(toast) = toast {
                store.show_toast(toast, cx);
            }
            store.load::<Vec<Service>>(cx);
            store.load::<Vec<Deployment>>(cx);
            store.load::<Vec<Member>>(cx);
            store.load::<Access>(cx);
            store.load::<Vec<Backup>>(cx);
            store.load::<Vec<Incident>>(cx);
            store.load::<Vec<Notification>>(cx);
        });
        // The button in the bar at the top changes the theme too.
        Theme::on_color_mode_change(cx, |mode, cx| {
            if Self::get(cx).settings.color_mode != mode {
                Self::change_settings(cx, |settings| settings.color_mode = mode);
            }
        })
        .detach();
    }

    pub fn global(cx: &App) -> Entity<Self> {
        cx.global::<Shared>().0.clone()
    }

    pub fn get(cx: &App) -> &Self {
        cx.global::<Shared>().0.read(cx)
    }

    /// Changes the data from any part of the app.
    pub fn change<R>(cx: &mut App, change: impl FnOnce(&mut Self, &mut Context<Self>) -> R) -> R {
        Self::global(cx).update(cx, change)
    }

    pub fn format(&self) -> Format {
        let name = self.settings.time_zone.as_deref();
        let time_zone = name.and_then(|name| TimeZone::get(name).ok());
        Format {
            time_zone: time_zone.unwrap_or_else(TimeZone::system),
            clock: self.clock,
        }
    }

    /// Runs a function of the server after the simulated delay.
    pub fn request<T: 'static>(
        &self,
        cx: &mut Context<Self>,
        handler: impl FnOnce(&mut Server, &mut Context<Server>) -> Result<T> + 'static,
    ) -> Task<Result<T>> {
        let server = self.server.clone();
        let delay = Duration::from_millis(self.settings.delay);
        cx.spawn(async move |this, cx| {
            if !delay.is_zero() {
                cx.background_executor().timer(delay).await;
            }
            if this
                .read_with(cx, |this, _| this.settings.failing)
                .unwrap_or(true)
            {
                return Err(ApiError::new("The server returned 503."));
            }
            server.update(cx, handler)
        })
    }

    pub fn show_toast(&self, toast: impl Into<Toast>, cx: &mut App) {
        self.toasts.update(cx, |toasts, cx| toasts.show(toast, cx));
    }

    /// Shows a message from a page.
    pub fn toast(toast: impl Into<Toast>, cx: &mut App) {
        Self::change(cx, |store, cx| store.show_toast(toast, cx));
    }

    pub fn show_error(&self, title: impl Into<SharedString>, error: ApiError, cx: &mut App) {
        let toast = Toast::new(title).description(error.message);
        self.show_toast(toast.tone(Tone::Danger), cx);
    }

    /// Shows a toast while the task runs and another one with its result.
    fn follow<T: 'static>(
        &self,
        task: Task<Result<T>>,
        pending: Toast,
        done: Toast,
        failure: Toast,
        cx: &mut App,
    ) {
        let result = move |result: &Result<T>| match result {
            Ok(_) => done.tone(Tone::Success),
            Err(error) => {
                let toast = failure.description(error.message.clone());
                toast.tone(Tone::Danger)
            }
        };
        self.toasts
            .update(cx, |toasts, cx| toasts.follow(task, pending, result, cx))
            .detach();
    }

    /// Gives the settings to the design system.
    fn apply_settings(&self, cx: &mut App) {
        Theme::set_color_mode(self.settings.color_mode, cx);
        Theme::set_density(self.settings.density, cx);
    }

    pub fn change_settings(cx: &mut App, change: impl FnOnce(&mut Settings)) {
        Self::change(cx, |store, cx| {
            change(&mut store.settings);
            store.apply_settings(cx);
            if let Some(folder) = &store.folder {
                // Without a disk, the settings stay until the app ends.
                settings::write(folder, &store.settings).ok();
            }
            cx.notify();
        });
    }
}

/// Says where the settings are that the app did not read.
fn unreadable(found: &Found) -> Option<Toast> {
    let (path, text) = match found {
        Found::Nothing | Found::Saved(_) => return None,
        Found::Kept(path) => (
            path,
            "The app starts with the first settings. The old settings are in",
        ),
        Found::Blocked(path) => (
            path,
            "The app does not save changes, so that it does not replace",
        ),
    };
    let toast = Toast::new("The saved settings are not readable")
        .description(format!("{text} {}", path.display()))
        .tone(Tone::Warning);
    Some(toast.duration(Duration::ZERO))
}
