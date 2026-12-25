//! One dialog at a time. The messenger says which one is open.

mod forms;
mod people;
mod settings;

use cofob_design_system::{Dialog as DialogFrame, Size};
use gpui::{
    AnyView, App, AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render,
    SharedString, Window, div,
};

use crate::store::{Dialog, Messenger};

#[derive(Default)]
pub struct Dialogs {
    open: Option<Dialog>,
    /// The view stays after the dialog closes, so that the transition can end.
    view: Option<AnyView>,
}

impl Dialogs {
    pub fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        let messenger = Messenger::global(cx);
        cx.observe_in(&messenger, window, Self::update).detach();
        Self::default()
    }

    fn update(
        &mut self,
        messenger: Entity<Messenger>,
        window: &mut Window,
        cx: &mut Context<Self>,
    ) {
        let dialog = messenger.read(cx).dialog.clone();
        if self.open == dialog {
            return;
        }
        if let Some(dialog) = &dialog {
            self.view = Some(view(dialog, window, cx));
        }
        self.open = dialog;
        cx.notify();
    }
}

fn view(dialog: &Dialog, window: &mut Window, cx: &mut App) -> AnyView {
    let dialog = dialog.clone();
    match dialog {
        Dialog::NewChat | Dialog::Contact { .. } => {
            cx.new(|_| people::PeopleDialog::new(dialog)).into()
        }
        Dialog::Forward { chat, messages } => cx
            .new(|cx| people::ForwardDialog::new(chat, messages, window, cx))
            .into(),
        Dialog::Reaction { chat, message } => {
            cx.new(|_| people::ReactionDialog { chat, message }).into()
        }
        Dialog::Sticker { id } => cx.new(|_| people::StickerDialog { id }).into(),
        Dialog::NewGroup => cx.new(|cx| forms::GroupDialog::new(window, cx)).into(),
        Dialog::Members { chat } => cx
            .new(|cx| forms::MembersDialog::new(chat, window, cx))
            .into(),
        Dialog::Poll { chat } => cx.new(|cx| forms::PollDialog::new(chat, window, cx)).into(),
        Dialog::Place { chat } => cx
            .new(|cx| forms::PlaceDialog::new(chat, window, cx))
            .into(),
        Dialog::Settings => cx
            .new(|cx| settings::SettingsDialog::new(window, cx))
            .into(),
    }
}

fn frame(title: impl Into<SharedString>, cx: &App) -> DialogFrame {
    DialogFrame::new("dialog", title)
        .size(Size::Sm)
        .open(Messenger::get(cx).dialog.is_some())
        .on_open_change(|open, _, cx| {
            if !open {
                Messenger::change(cx, Messenger::close_dialog);
            }
        })
}

impl Render for Dialogs {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        div().children(self.view.clone())
    }
}
