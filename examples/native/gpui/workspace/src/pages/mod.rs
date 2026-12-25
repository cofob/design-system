mod files;
mod notes;
mod settings;
mod tasks;
mod today;

use cofob_design_system::{TextFieldState, TextareaState};
use gpui::{AppContext as _, Context, Entity, SharedString, Window};

pub use self::{
    files::Files,
    notes::{Notes, create as create_note},
    settings::SettingsPage,
    tasks::Tasks,
    today::Today,
};

/// A field with a first text.
fn text_field<V: 'static>(
    text: impl Into<SharedString>,
    window: &mut Window,
    cx: &mut Context<V>,
) -> Entity<TextFieldState> {
    cx.new(|cx| TextFieldState::new(window, cx).default_value(text, window, cx))
}

fn text_area<V: 'static>(
    text: impl Into<SharedString>,
    window: &mut Window,
    cx: &mut Context<V>,
) -> Entity<TextareaState> {
    cx.new(|cx| TextareaState::new(window, cx).default_value(text, window, cx))
}
