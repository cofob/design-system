//! The open page, its filters, and the pages before and after it.

use std::collections::BTreeMap;

use cofob_design_system::{ConfirmOptions, confirm_dialog};
use gpui::{AnyWindowHandle, App, AppContext as _, Context, Entity, Global, SharedString};

/// A page and its filters, such as `/services?status=failed`.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Route {
    pub path: String,
    query: BTreeMap<String, SharedString>,
}

impl Route {
    pub fn new(path: impl Into<String>) -> Self {
        Self {
            path: path.into(),
            query: BTreeMap::new(),
        }
    }

    pub fn with(mut self, name: &str, value: &str) -> Self {
        self.set(name, value);
        self
    }

    /// An empty value removes the filter.
    fn set(&mut self, name: &str, value: &str) {
        if value.is_empty() {
            self.query.remove(name);
        } else {
            self.query.insert(name.into(), value.to_string().into());
        }
    }

    /// The value of a filter, or an empty text.
    pub fn get(&self, name: &str) -> SharedString {
        self.query.get(name).cloned().unwrap_or_default()
    }

    /// The parts of the path, such as `services`, `auth`, and `logs`.
    pub fn segments(&self) -> Vec<&str> {
        self.path
            .split('/')
            .filter(|part| !part.is_empty())
            .collect()
    }

    pub fn page(&self) -> usize {
        self.get("page").parse().unwrap_or(1)
    }
}

impl From<&str> for Route {
    fn from(link: &str) -> Self {
        let (path, query) = link.split_once('?').unwrap_or((link, ""));
        let pairs = query.split('&').filter_map(|pair| pair.split_once('='));
        pairs.fold(Self::new(path), |route, (name, value)| {
            route.with(name, value)
        })
    }
}

impl From<String> for Route {
    fn from(link: String) -> Self {
        link.as_str().into()
    }
}

pub struct Router {
    entries: Vec<Route>,
    position: usize,
    /// The window that asks before a person leaves unsaved changes.
    window: Option<AnyWindowHandle>,
    pub unsaved: bool,
}

struct Shared(Entity<Router>);

impl Global for Shared {}

impl Router {
    pub fn start(cx: &mut App) {
        let router = cx.new(|_| Self {
            entries: vec![Route::new("/")],
            position: 0,
            window: None,
            unsaved: false,
        });
        cx.set_global(Shared(router));
    }

    pub fn global(cx: &App) -> Entity<Self> {
        cx.global::<Shared>().0.clone()
    }

    pub fn set_window(window: AnyWindowHandle, cx: &mut App) {
        Self::global(cx).update(cx, |router, _| router.window = Some(window));
    }

    pub fn set_unsaved(unsaved: bool, cx: &mut App) {
        Self::global(cx).update(cx, |router, _| router.unsaved = unsaved);
    }

    fn push(&mut self, route: Route, cx: &mut Context<Self>) {
        self.entries.truncate(self.position + 1);
        self.entries.push(route);
        self.position += 1;
        cx.notify();
    }

    fn step(&mut self, forward: bool, cx: &mut Context<Self>) {
        let next = if forward {
            Some(self.position + 1)
        } else {
            self.position.checked_sub(1)
        };
        if let Some(next) = next.filter(|next| *next < self.entries.len()) {
            self.position = next;
            cx.notify();
        }
    }
}

pub fn current(cx: &App) -> Route {
    let router = cx.global::<Shared>().0.read(cx);
    router.entries[router.position].clone()
}

/// Opens a page. If the open page has changes that are not saved, the person decides first.
pub fn open(route: impl Into<Route>, cx: &mut App) {
    let route = route.into();
    if route != current(cx) {
        leave(cx, move |router, cx| router.push(route, cx));
    }
}

pub fn back(cx: &mut App) {
    leave(cx, |router, cx| router.step(false, cx));
}

pub fn forward(cx: &mut App) {
    leave(cx, |router, cx| router.step(true, cx));
}

fn leave(cx: &mut App, go: impl FnOnce(&mut Router, &mut Context<Router>) + 'static) {
    let router = Router::global(cx);
    let Some(window) = router.read(cx).window.filter(|_| router.read(cx).unsaved) else {
        router.update(cx, go);
        return;
    };
    // The window is busy with the click or the key now.
    cx.defer(move |cx| {
        window
            .update(cx, |_, window, cx| {
                confirm_leave(window, cx, move |_, cx| router.update(cx, go));
            })
            .ok();
    });
}

/// Asks before the unsaved changes are lost.
pub fn confirm_leave(
    window: &mut gpui::Window,
    cx: &mut App,
    go: impl FnOnce(&mut gpui::Window, &mut App) + 'static,
) {
    let question = ConfirmOptions::new("Leave without saving?")
        .description("The changes to the variables are lost.")
        .confirm_label("Leave")
        .cancel_label("Stay")
        .danger(true);
    confirm_dialog(question, window, cx, |confirmed, window, cx| {
        if confirmed {
            Router::set_unsaved(false, cx);
            go(window, cx);
        }
    });
}

/// Changes the filters of the open page. The history does not get a new entry.
pub fn set_query(changes: &[(&str, &str)], cx: &mut App) {
    Router::global(cx).update(cx, |router, cx| {
        let position = router.position;
        let route = &mut router.entries[position];
        let before = route.clone();
        for (name, value) in changes {
            route.set(name, value);
        }
        if *route != before {
            cx.notify();
        }
    });
}

#[cfg(test)]
mod tests {
    use super::Route;

    #[test]
    fn a_link_has_a_path_and_filters() {
        let route = Route::from("/services/auth?status=failed&page=2");
        assert_eq!(route.segments(), ["services", "auth"]);
        assert_eq!((route.get("status").as_ref(), route.page()), ("failed", 2));
        assert_eq!(route.with("status", "").get("status"), "");
    }
}
