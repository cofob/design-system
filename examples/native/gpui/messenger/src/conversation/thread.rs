use std::rc::Rc;

use cofob_design_system::{
    ButtonVariant, ChatAuthors, ChatMessage, ChatMessageStatus, ChatMessageVariant, ChatThread,
    DropdownMenu, EmptyState, Icon, IconButton, IconButtonSize,
};
use gpui::{AnyElement, App, Context, IntoElement as _, SharedString, WeakEntity, Window};

use super::{Conversation, body::message_body, message_menu};
use crate::{
    data::{media::picture, people::ME},
    format::{self, author_name, is_large_emoji},
    icons,
    store::Messenger,
    types::{Chat, ChatKind, Id, Message, Status},
};

/// The number of messages that the thread gets at once. It asks for more near its start and its end.
const PAGE: usize = 60;
const MAX: usize = 240;

/// The part of the messages that the thread has.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Range {
    from: usize,
    /// Without an end, new messages are a part of it.
    to: Option<usize>,
}

impl Range {
    fn last(count: usize) -> Self {
        Self {
            from: count.saturating_sub(PAGE),
            to: None,
        }
    }

    /// Starts at the end, or around a message that is far from it.
    pub fn around(list: &[Rc<Message>], id: Option<&Id>) -> Self {
        let index = id.and_then(|id| list.iter().position(|message| message.id == *id));
        match index {
            Some(index) if index + PAGE < list.len() => Self {
                from: index.saturating_sub(PAGE),
                to: Some(index + PAGE),
            },
            _ => Self::last(list.len()),
        }
    }

    fn end(self, count: usize) -> usize {
        self.to.unwrap_or(count).min(count)
    }

    /// Moves to a message that is not in the range.
    pub fn show(&mut self, list: &[Rc<Message>], id: &str) {
        let index = list.iter().position(|message| message.id == id);
        if let Some(index) = index
            && !(self.from..self.end(list.len())).contains(&index)
        {
            *self = Self {
                from: index.saturating_sub(PAGE / 2),
                to: Some(index + PAGE / 2),
            };
        }
    }

    fn older(self, count: usize) -> Self {
        let from = self.from.saturating_sub(PAGE);
        let to = if self.end(count) - from > MAX {
            Some(from + MAX)
        } else {
            self.to
        };
        Self { from, to }
    }

    fn newer(self, count: usize) -> Self {
        let to = self.end(count) + PAGE;
        Self {
            from: self.from.max(to.saturating_sub(MAX)),
            to: (to < count).then_some(to),
        }
    }
}

fn is_plain(message: &Message) -> bool {
    let first = message.reply_to.is_none() && message.forwarded_from.is_none();
    first && (message.content.sticker.is_some() || is_large_emoji(message))
}

fn chat_message(chat: &Chat, message: &Rc<Message>, show_status: bool) -> ChatMessage {
    let own = message.author == ME;
    let result = ChatMessage::new(message.id.clone(), author_name(chat, message))
        .own(own)
        .date_time(message.time)
        .edited(message.edited);
    if message.event {
        let text = message.content.text.clone().unwrap_or_default();
        return result.text(text).variant(ChatMessageVariant::Event);
    }
    let (id, content) = (chat.id.clone(), message.clone());
    let mut result = result
        .text(format::summarize(message))
        .body(move |window, cx| message_body(&id, &content, window, cx));
    if is_plain(message) {
        result = result.variant(ChatMessageVariant::Plain);
    }
    if let Some(image) = chat.image.as_ref().filter(|_| message.author == "channel") {
        result = result.avatar(picture(image));
    }
    match message.status.filter(|_| own && show_status) {
        Some(status) => result.status(match status {
            Status::Sending => ChatMessageStatus::Sending,
            Status::Sent => ChatMessageStatus::Sent,
            Status::Read => ChatMessageStatus::Read,
            Status::Failed => ChatMessageStatus::Failed,
        }),
        None => result,
    }
}

impl Conversation {
    /// Gives the thread new messages only after a change, so that it keeps the heights of the others.
    pub(super) fn read_messages(&mut self, cx: &App) {
        let messenger = Messenger::get(cx);
        let Some(chat) = messenger.chat(&self.chat) else {
            return;
        };
        let list = messenger.list(&self.chat);
        let end = self.range.end(list.len());
        let list = &list[self.range.from.min(end)..end];
        let same = list.len() == self.source.len()
            && list
                .iter()
                .zip(&self.source)
                .all(|(left, right)| Rc::ptr_eq(left, right));
        if same {
            return;
        }
        let last_own = list
            .iter()
            .rfind(|message| message.author == ME && !message.event);
        let last_own = last_own.map(|message| message.id.clone());
        self.source = list.to_vec();
        self.shown = list
            .iter()
            .map(|message| {
                let open = matches!(message.status, Some(Status::Sending | Status::Failed));
                let last = Some(&message.id) == last_own.as_ref();
                chat_message(chat, message, last || open)
            })
            .collect();
    }

    fn set_range(&mut self, change: impl FnOnce(Range, usize) -> Range, cx: &mut Context<Self>) {
        let count = Messenger::get(cx).list(&self.chat).len();
        self.range = change(self.range, count);
        self.read_messages(cx);
        cx.notify();
    }

    pub(super) fn thread(&self, chat: &Chat, cx: &mut Context<Self>) -> AnyElement {
        let messenger = Messenger::get(cx);
        let count = messenger.list(&chat.id).len();
        if count == 0 {
            return EmptyState::new("No messages").into_any_element();
        }
        let (now, zone) = (messenger.now(), messenger.options.time_zone.clone());
        let typing = messenger.typing_names(&chat.id);
        let handler = |change: fn(Range, usize) -> Range, this: WeakEntity<Self>| {
            move |_: &mut Window, cx: &mut App| {
                this.update(cx, |this, cx| this.set_range(change, cx)).ok();
            }
        };
        let this = cx.weak_entity();
        let id = chat.id.clone();
        let mut thread = ChatThread::new("thread", format!("Messages in {}", chat.title))
            .messages(self.shown.clone())
            .authors(if chat.kind == ChatKind::Group {
                ChatAuthors::Others
            } else {
                ChatAuthors::None
            })
            .full_height(true)
            .focusable_messages(true)
            .time_zone(zone.clone())
            .format_date(move |date| format::day(date, now, &zone))
            .format_time(|time| time.strftime("%H:%M").to_string().into())
            .typing(typing)
            .track(&self.thread)
            .on_retry(move |message, _, cx| {
                Messenger::change(cx, |messenger, cx| messenger.retry(&id, &message.id, cx));
            })
            .on_jump_to_end(handler(|_, count| Range::last(count), this.clone()));
        if let Some(id) = &self.unread_from {
            thread = thread.unread_from(id.clone());
        }
        if self.range.from > 0 {
            thread = thread.on_load_older(handler(Range::older, this.clone()));
        }
        if self.range.end(count) < count {
            thread = thread.on_load_newer(handler(Range::newer, this.clone()));
        }
        if let Some(selected) = &self.selected {
            return thread
                .selected(selected.iter().cloned())
                .on_selected_change(move |ids, _, cx| {
                    let ids = ids.to_vec();
                    this.update(cx, |this, cx| this.select(Some(ids), cx)).ok();
                })
                .into_any_element();
        }
        let entries = {
            let chat = chat.id.clone();
            move |id: &SharedString, cx: &App| {
                let messenger = Messenger::get(cx);
                let chat = messenger.chat(&chat);
                let message = chat.and_then(|chat| messenger.message(&chat.id, id));
                match chat.zip(message) {
                    Some((chat, message)) => message_menu::message_menu(chat, message),
                    None => Vec::new(),
                }
            }
        };
        let run = move |id: &SharedString, action: &str, window: &mut Window, cx: &mut App| {
            let action = SharedString::new(action);
            this.update(cx, |this, cx| {
                this.run_message_action(id, &action, window, cx);
            })
            .ok();
        };
        thread
            .actions({
                let (entries, run) = (entries.clone(), run.clone());
                move |message, _, cx| {
                    let button = IconButton::new("message-menu-button", "Message menu")
                        .icon(Icon::new(icons::ELLIPSIS_VERTICAL))
                        .variant(ButtonVariant::Ghost)
                        .size(IconButtonSize::Xs);
                    let (id, run) = (message.id.clone(), run.clone());
                    DropdownMenu::new("message-menu", button)
                        .items(entries(&message.id, cx))
                        .on_select(move |action, window, cx| run(&id, action, window, cx))
                }
            })
            .menu(move |message, cx| entries(&message.id, cx))
            .on_menu_select(move |message, action, window, cx| {
                run(&message.id, action, window, cx);
            })
            .into_any_element()
    }
}
