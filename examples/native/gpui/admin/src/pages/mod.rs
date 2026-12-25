mod account;
mod backups;
mod members;
mod overview;
mod service;
mod services;

use cofob_design_system::{Alert, TextEvent, TextFieldState, Tone};
use gpui::{AppContext as _, Context, Entity, SharedString, Window};

pub use self::{
    account::Account, backups::Backups, members::Members, overview::Overview, service::ServicePage,
    services::Services,
};
use crate::{
    router::{self, Router},
    server::ApiError,
};

/// A search field that has the text of the filter `q` of the address.
fn search_field<V: 'static>(window: &mut Window, cx: &mut Context<V>) -> Entity<TextFieldState> {
    let text = router::current(cx).get("q");
    let field = cx.new(|cx| TextFieldState::new(window, cx).default_value(text, window, cx));
    cx.subscribe(&field, |_, field, event, cx| {
        if matches!(event, TextEvent::Change) {
            let text = field.read(cx).value(cx);
            router::set_query(&[("q", &text), ("page", "")], cx);
        }
    })
    .detach();
    let shown = field.clone();
    cx.observe_in(&Router::global(cx), window, move |_, _, window, cx| {
        let text = router::current(cx).get("q");
        if shown.read(cx).value(cx) != text {
            shown.update(cx, |field, cx| field.set_value(text, window, cx));
        }
    })
    .detach();
    field
}

/// A field with a first text.
fn text_field<V: 'static>(
    text: impl Into<SharedString>,
    window: &mut Window,
    cx: &mut Context<V>,
) -> Entity<TextFieldState> {
    cx.new(|cx| TextFieldState::new(window, cx).default_value(text, window, cx))
}

/// The error of a form. The fields show their own errors.
fn form_failure(title: &'static str, error: Option<&ApiError>) -> Option<Alert> {
    let error = error.filter(|error| error.fields.is_empty())?;
    Some(
        Alert::new("failure")
            .tone(Tone::Danger)
            .title(title)
            .text(error.message.clone()),
    )
}

/// The error of one field.
fn field_error(error: Option<&ApiError>, field: &str) -> Option<SharedString> {
    error.and_then(|error| error.fields.get(field)).cloned()
}

fn is_email(text: &str) -> bool {
    let valid = |part: &str| !part.is_empty() && !part.contains(['@', ' ']);
    text.split_once('@').is_some_and(|(name, domain)| {
        let host = domain.rsplit_once('.');
        valid(name)
            && valid(domain)
            && host.is_some_and(|(host, end)| !host.is_empty() && !end.is_empty())
    })
}

#[cfg(test)]
mod tests {
    use super::is_email;

    #[test]
    fn an_email_address_has_a_name_and_a_domain() {
        assert!(is_email("ines.varga@example.com"));
        for text in [
            "",
            "ines",
            "ines@example",
            "@example.com",
            "in es@example.com",
            "a@b@c.de",
        ] {
            assert!(!is_email(text), "{text}");
        }
    }
}
