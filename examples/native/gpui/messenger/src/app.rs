//! The window: the list of chats, the conversation, and the information.

use cofob_design_system::{
    AppShell, ButtonVariant, Drawer, EmptyState, Icon, IconButton, IconButtonSize, Panel, Side,
    Splitter, SplitterPane, SplitterValue, ToastViewport,
};
use gpui::{
    Action, App, AppContext as _, Context, Entity, IntoElement, KeyBinding, ParentElement as _,
    Render, Styled as _, Window, actions, div, prelude::FluentBuilder as _,
};

use crate::{
    chats::ChatList,
    conversation::{self, Conversation},
    dialogs::Dialogs,
    icons,
    info::chat_info,
    store::{Dialog, Messenger},
    types::{Chat, Id},
};

actions!(
    messenger,
    [
        Search,
        NextChat,
        PreviousChat,
        NewChat,
        NewGroup,
        OpenSettings
    ]
);

/// The widths from which the window has two and three columns, in pixels at a zoom of 1.
const TWO_COLUMNS: f32 = 720.;
const THREE_COLUMNS: f32 = 1200.;

pub fn bind_keys(cx: &mut App) {
    let key = |apple, other| {
        if cfg!(target_os = "macos") {
            apple
        } else {
            other
        }
    };
    cx.bind_keys([
        KeyBinding::new(key("cmd-k", "ctrl-k"), Search, None),
        KeyBinding::new(key("cmd-n", "ctrl-n"), NewChat, None),
        KeyBinding::new(key("cmd-,", "ctrl-,"), OpenSettings, None),
        KeyBinding::new("alt-down", NextChat, None),
        KeyBinding::new("alt-up", PreviousChat, None),
        KeyBinding::new("escape", conversation::Cancel, Some(conversation::CONTEXT)),
    ]);
}

pub struct Main {
    list: Entity<ChatList>,
    conversation: Option<Entity<Conversation>>,
    dialogs: Entity<Dialogs>,
    /// The number of the data. After a reset, the conversation starts again too.
    session: usize,
    sizes: SplitterValue,
    /// The window shows the list or a chat.
    pub narrow: bool,
    wide: bool,
    info_column: bool,
    /// The chat of the open drawer. Another chat closes it.
    info_drawer: Option<Id>,
}

impl Main {
    pub fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        let messenger = Messenger::global(cx);
        cx.observe_in(&messenger, window, |this, _, window, cx| {
            this.update(window, cx);
        })
        .detach();
        cx.observe_window_bounds(window, Self::update).detach();
        cx.observe_window_activation(window, |_, window, cx| {
            let active = window.is_window_active();
            Messenger::change(cx, |messenger, cx| {
                messenger.active = active;
                cx.notify();
            });
        })
        .detach();
        on_action(window, cx, |this, _: &Search, window, cx| {
            if this.narrow {
                Messenger::change(cx, Messenger::close_chat);
            }
            this.list
                .update(cx, |list, cx| list.focus_search(window, cx));
        });
        on_action(window, cx, |this, _: &NextChat, _, cx| this.go(1, cx));
        on_action(window, cx, |this, _: &PreviousChat, _, cx| this.go(-1, cx));
        on_action(window, cx, |_, _: &NewChat, _, cx| {
            open(Dialog::NewChat, cx);
        });
        on_action(window, cx, |_, _: &NewGroup, _, cx| {
            open(Dialog::NewGroup, cx);
        });
        on_action(window, cx, |_, _: &OpenSettings, _, cx| {
            open(Dialog::Settings, cx);
        });
        let mut main = Self {
            list: cx.new(|cx| ChatList::new(window, cx)),
            conversation: None,
            dialogs: cx.new(|cx| Dialogs::new(window, cx)),
            session: 0,
            sizes: SplitterValue::default(),
            narrow: false,
            wide: false,
            info_column: true,
            info_drawer: None,
        };
        main.update(window, cx);
        main
    }

    /// Follows the messenger and the width of the window.
    fn update(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        let width = window.viewport_size().width / window.rem_size() * 16.;
        self.narrow = width < TWO_COLUMNS;
        self.wide = width >= THREE_COLUMNS;
        let messenger = Messenger::get(cx);
        let last = (!self.narrow).then(|| messenger.last_chat.clone());
        let current = messenger.open.clone().or(last);
        let chat = current.and_then(|id| messenger.chat(&id)).cloned();
        let title = match messenger.unread_count() {
            0 => "Messenger".into(),
            count => format!("({count}) Messenger"),
        };
        window.set_window_title(&title);
        let session = messenger.session;
        let id = chat.as_ref().map(|chat| chat.id.clone());
        if self.chat(cx) != id || self.session != session {
            let main = cx.weak_entity();
            // The list of a narrow window goes away, and so does the last chat.
            let last = self.conversation.as_ref();
            let focus = messenger.open.is_some() && self.narrow
                || last.is_some_and(|last| last.read(cx).has_focus(window, cx));
            self.conversation =
                chat.map(|chat| cx.new(|cx| Conversation::new(&chat, main, window, cx)));
            if let Some(conversation) = self.conversation.clone().filter(|_| focus) {
                cx.on_next_frame(window, move |_, window, cx| {
                    conversation.update(cx, |this, cx| this.focus_text(window, cx));
                });
            }
            self.session = session;
        }
        let shown = id.filter(|_| !self.narrow);
        self.list.update(cx, |list, cx| {
            if list.current != shown {
                list.current = shown;
                cx.notify();
            }
        });
        cx.notify();
    }

    fn chat(&self, cx: &App) -> Option<Id> {
        let conversation = self.conversation.as_ref()?;
        Some(conversation.read(cx).chat.clone())
    }

    /// Opens the next or the previous chat of the list.
    fn go(&self, step: isize, cx: &mut Context<Self>) {
        let current = self.chat(cx);
        let messenger = Messenger::get(cx);
        let chats = messenger.sorted_chats().into_iter();
        let ids: Vec<Id> = chats
            .filter(|chat| !chat.archived)
            .map(|chat| chat.id.clone())
            .collect();
        let index = ids.iter().position(|id| Some(id) == current.as_ref());
        let next = index.map_or(0, |index| index as isize + step);
        let next = usize::try_from(next).ok().and_then(|next| ids.get(next));
        if let Some(id) = next.filter(|_| messenger.dialog.is_none()) {
            Messenger::change(cx, |messenger, cx| messenger.open_chat(id, cx));
        }
    }

    pub fn info_open(&self) -> bool {
        if self.wide {
            self.info_column
        } else {
            self.info_drawer.is_some()
        }
    }

    pub fn toggle_info(&mut self, _: &mut Window, cx: &mut Context<Self>) {
        if self.wide {
            self.info_column = !self.info_column;
        } else if self.info_drawer.is_none() {
            self.info_drawer = self.chat(cx);
        } else {
            self.info_drawer = None;
        }
        cx.notify();
    }

    fn info_panel(chat: &Chat, cx: &mut Context<Self>) -> Panel {
        let close = IconButton::new("close-info", "Close information")
            .icon(Icon::new(icons::X))
            .size(IconButtonSize::Sm)
            .variant(ButtonVariant::Ghost)
            .on_click(cx.listener(|this, _, _, cx| {
                this.info_column = false;
                cx.notify();
            }));
        Panel::new(format!("info {}", chat.id))
            .title("Information")
            .action(close)
            .child(chat_info(chat, cx))
    }

    fn info_drawer(&self, chat: &Chat, cx: &mut Context<Self>) -> Drawer {
        let this = cx.weak_entity();
        Drawer::new("info-drawer", "Information")
            .side(Side::Right)
            .open(self.info_drawer.as_ref() == Some(&chat.id))
            .on_open_change(move |open, _, cx| {
                this.update(cx, |this, cx| {
                    if !open {
                        this.info_drawer = None;
                    }
                    cx.notify();
                })
                .ok();
            })
            .child(chat_info(chat, cx))
    }
}

/// Runs for a shortcut or an item of the menu, wherever the focus is.
fn on_action<A: Action>(
    window: &Window,
    cx: &mut Context<Main>,
    run: fn(&mut Main, &A, &mut Window, &mut Context<Main>),
) {
    let (main, window) = (cx.weak_entity(), window.window_handle());
    App::on_action(cx, move |action: &A, cx| {
        let (main, action) = (main.clone(), action.boxed_clone());
        // The window is busy with the key now.
        cx.defer(move |cx| {
            window
                .update(cx, |_, window, cx| {
                    let action = action.as_any().downcast_ref::<A>();
                    main.update(cx, |main, cx| {
                        if let Some(action) = action {
                            run(main, action, window, cx);
                        }
                    })
                    .ok();
                })
                .ok();
        });
    });
}

fn open(dialog: Dialog, cx: &mut App) {
    Messenger::change(cx, |messenger, cx| messenger.open_dialog(dialog, cx));
}

impl Render for Main {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let messenger = Messenger::get(cx);
        let toasts = messenger.toasts.clone();
        let chat = self.chat(cx).and_then(|id| messenger.chat(&id).cloned());
        let conversation = match &self.conversation {
            Some(conversation) => conversation.clone().into_any_element(),
            None => EmptyState::new("No chat is open").into_any_element(),
        };
        let content = if self.narrow {
            match &self.conversation {
                Some(_) => conversation,
                None => self.list.clone().into_any_element(),
            }
        } else {
            let this = cx.weak_entity();
            let info = chat.as_ref().filter(|_| self.wide && self.info_column);
            let info = info.map(|chat| Self::info_panel(chat, cx));
            Splitter::new("columns")
                .value(self.sizes.clone())
                .on_value_change(move |sizes, _, cx| {
                    this.update(cx, |this, cx| {
                        this.sizes = sizes.clone();
                        cx.notify();
                    })
                    .ok();
                })
                .pane(
                    SplitterPane::new("list", self.list.clone())
                        .label("Width of the list")
                        .size(384.)
                        .min(256.)
                        .max(512.),
                )
                .pane(SplitterPane::new("chat", conversation).min(320.))
                .when_some(info, |splitter, info| {
                    splitter.pane(
                        SplitterPane::new("info", info)
                            .label("Width of the information")
                            .size(352.)
                            .min(256.)
                            .max(512.),
                    )
                })
                .into_any_element()
        };
        let drawer = chat.filter(|_| !self.wide);
        let drawer = drawer.map(|chat| self.info_drawer(&chat, cx));
        div()
            .size_full()
            .child(AppShell::new("messenger").full_height(true).child(content))
            .children(drawer)
            .child(self.dialogs.clone())
            .child(ToastViewport::new(&toasts))
    }
}
