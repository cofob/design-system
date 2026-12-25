//! The open page, its state, and the pages before and after it.

use std::collections::BTreeMap;

use gpui::{App, AppContext as _, Context, Entity, Global, SharedString};

/// A page and its state, such as `/tasks?person=mira`.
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

    pub fn note(id: &str) -> Self {
        Self::new("/notes").with("note", id)
    }

    pub fn task(id: &str) -> Self {
        Self::new("/tasks").with("task", id)
    }

    pub fn file(id: &str) -> Self {
        Self::new("/files").with("file", id)
    }

    /// The tasks of a person.
    pub fn person(id: &str) -> Self {
        Self::new("/tasks").with("person", id)
    }

    /// An empty value removes the name.
    pub fn with(mut self, name: &str, value: &str) -> Self {
        if value.is_empty() {
            self.query.remove(name);
        } else {
            self.query.insert(name.into(), value.to_string().into());
        }
        self
    }

    /// The value of a name, or an empty text.
    pub fn get(&self, name: &str) -> SharedString {
        self.query.get(name).cloned().unwrap_or_default()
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
}

struct Shared(Entity<Router>);

impl Global for Shared {}

impl Router {
    pub fn start(cx: &mut App) {
        let router = cx.new(|_| Self {
            entries: vec![Route::new("/")],
            position: 0,
        });
        cx.set_global(Shared(router));
    }

    pub fn global(cx: &App) -> Entity<Self> {
        cx.global::<Shared>().0.clone()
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

pub fn open(route: impl Into<Route>, cx: &mut App) {
    let route = route.into();
    if route == current(cx) {
        return;
    }
    Router::global(cx).update(cx, |router, cx| {
        router.entries.truncate(router.position + 1);
        router.entries.push(route);
        router.position += 1;
        cx.notify();
    });
}

pub fn back(cx: &mut App) {
    Router::global(cx).update(cx, |router, cx| router.step(false, cx));
}

pub fn forward(cx: &mut App) {
    Router::global(cx).update(cx, |router, cx| router.step(true, cx));
}

#[cfg(test)]
mod tests {
    use super::Route;

    #[test]
    fn an_address_has_a_path_and_a_state() {
        let route = Route::from("/tasks?person=mira&task=bearings");
        assert_eq!(route.path, "/tasks");
        assert_eq!(route.get("person"), "mira");
        assert_eq!(route.with("person", ""), Route::task("bearings"));
    }
}
