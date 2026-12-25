use cofob_design_system::{Alert, Button, ButtonVariant, Size, Skeleton, Stack, Tone};
use gpui::{
    App, IntoElement, ParentElement as _, SharedString, Styled as _, Window, div, relative,
};

use crate::store::{Data, Resource, Store};

/// The error of a request with a button for another request.
pub fn load_error(
    title: impl Into<SharedString>,
    error: &SharedString,
    loading: bool,
    retry: impl Fn(&mut Window, &mut App) + 'static,
) -> Alert {
    let title = title.into();
    let button = Button::new("retry", "Try again")
        .variant(ButtonVariant::Secondary)
        .size(Size::Sm)
        .loading(loading)
        .on_click(move |_, window, cx| retry(window, cx));
    Alert::new(format!("error {title}"))
        .tone(Tone::Danger)
        .title(title)
        .text(error.clone())
        .child(div().flex().child(button))
}

/// Shows a placeholder, an error, or the data. Old data stays below the error of a reload.
pub fn loaded<T: Data, E: IntoElement>(
    name: &str,
    resource: &Resource<T>,
    content: impl FnOnce(&T) -> E,
) -> Stack {
    let error = resource.error.as_ref().map(|error| {
        let title = format!("The {name} did not load");
        load_error(title, error, resource.loading, |_, cx| {
            Store::change(cx, |store, cx| store.load::<T>(cx));
        })
    });
    let placeholder = resource.data.is_none() && error.is_none();
    Stack::new()
        .children(error)
        .children(placeholder.then(skeleton))
        .children(resource.data.as_ref().map(content))
}

pub fn skeleton() -> Stack {
    Stack::new()
        .child(Skeleton::new().width(relative(0.4)))
        .child(Skeleton::new())
        .child(Skeleton::new().width(relative(0.7)))
}
