//! The people, the photos, the files, and the links of a chat.

use std::rc::Rc;

use cofob_design_system::{
    Align, Badge, ButtonVariant, DescriptionItem, DescriptionList, Gap, Heading, HeadingSize, Icon,
    IconButton, IconButtonSize, Inline, Justify, List, ListItem, Size, Stack, Switch, TabItem,
    Tabs, Text, TextPart, TextTone,
};
use gpui::{
    AnyElement, App, IntoElement as _, ParentElement as _, SharedString, div,
    prelude::FluentBuilder as _,
};

use crate::{
    chats::{chat_avatar, person_avatar},
    conversation::{file_list, link_preview, photo_grid},
    data::people::{ME, find_person, person_name},
    format, icons,
    links::{chat_link, open_link},
    store::{Dialog, Messenger},
    types::{Chat, ChatKind, FileItem, Link, Member, Message, Photo, Role},
};

/// The photos, the files, and the links. Only kinds that exist have a tab.
fn shared(messages: &[Rc<Message>]) -> Option<AnyElement> {
    let newest = || messages.iter().rev().map(|message| &message.content);
    let photos: Vec<Photo> = newest()
        .flat_map(|content| content.photos.clone())
        .collect();
    let files: Vec<FileItem> = newest().flat_map(|content| content.files.clone()).collect();
    let links: Vec<Link> = newest()
        .filter_map(|content| content.link.clone())
        .collect();
    let mut kinds: Vec<(&'static str, AnyElement)> = Vec::new();
    if !photos.is_empty() {
        kinds.push(("Photos", photo_grid(&photos).into_any_element()));
    }
    if !files.is_empty() {
        kinds.push(("Files", file_list(&files).into_any_element()));
    }
    if !links.is_empty() {
        let links = links.iter().enumerate();
        let previews = links.map(|(index, link)| link_preview(("link", index), link));
        let stack = Stack::new().gap(Gap::Sm).children(previews);
        kinds.push(("Links", stack.into_any_element()));
    }
    match kinds.len() {
        0 => None,
        1 => {
            let (label, content) = kinds.remove(0);
            let title = Heading::new(label).level(3).size(HeadingSize::Sm);
            Some(
                Stack::new()
                    .gap(Gap::Sm)
                    .child(title)
                    .child(content)
                    .into_any_element(),
            )
        }
        _ => {
            let tabs = kinds
                .into_iter()
                .map(|(label, content)| TabItem::new(label, label).child(content));
            Some(Tabs::new("shared", "Shared", tabs.collect::<Vec<_>>()).into_any_element())
        }
    }
}

fn member(chat: &Chat, member: &Member) -> ListItem {
    let name = person_name(&member.id);
    let link = chat_link(&member.id, None);
    let item = ListItem::new(member.id.clone(), name)
        .leading(person_avatar(&member.id))
        .on_click(move |_, _, cx| open_link(&link, cx));
    let role = match member.role {
        Role::Owner => "Owner",
        Role::Admin => "Admin",
        Role::Member => {
            let (chat, id) = (chat.id.clone(), member.id.clone());
            let label = SharedString::from(format!("Remove {name}"));
            let remove = IconButton::new("remove", label.clone())
                .icon(Icon::new(icons::USER_MINUS))
                .size(IconButtonSize::Sm)
                .variant(ButtonVariant::Ghost)
                .on_click(move |_, _, cx| {
                    Messenger::change(cx, |messenger, cx| messenger.remove_member(&chat, &id, cx));
                });
            return item.trailing(TextPart::element(label, remove));
        }
    };
    item.trailing(Badge::new(role).id("role").size(Size::Sm))
}

fn members(chat: &Chat) -> Stack {
    let id = chat.id.clone();
    let add = IconButton::new("add-members", "Add members")
        .icon(Icon::new(icons::USER_PLUS))
        .size(IconButtonSize::Sm)
        .variant(ButtonVariant::Ghost)
        .on_click(move |_, _, cx| {
            let dialog = Dialog::Members { chat: id.clone() };
            Messenger::change(cx, |messenger, cx| messenger.open_dialog(dialog, cx));
        });
    let title = format::count(chat.members.len() + 1, "member");
    let you = ListItem::new(ME, "You").leading(person_avatar(ME));
    let items = chat.members.iter().map(|one| member(chat, one));
    Stack::new()
        .gap(Gap::Xs)
        .child(
            Inline::new()
                .justify(Justify::Between)
                .child(Heading::new(title).level(3).size(HeadingSize::Sm))
                .child(add),
        )
        .child(
            List::new("members")
                .label("Members")
                .items([you].into_iter().chain(items)),
        )
}

fn details(chat: &Chat) -> Option<DescriptionList> {
    let person = chat
        .members
        .first()
        .filter(|_| chat.kind == ChatKind::Person);
    let mut list = DescriptionList::new("details");
    if let Some(person) = person.and_then(|member| find_person(&member.id)) {
        list = list
            .item(DescriptionItem::new("Phone", person.phone))
            .item(DescriptionItem::new(
                "Username",
                format!("@{}", person.username),
            ))
            .when(!person.about.is_empty(), |list| {
                list.item(DescriptionItem::new("About", person.about))
            });
        return Some(list);
    }
    let about = chat.about.clone()?;
    Some(list.item(DescriptionItem::new("About", about)))
}

pub fn chat_info(chat: &Chat, cx: &App) -> Stack {
    let messenger = Messenger::get(cx);
    let id = chat.id.clone();
    let summary = Stack::new()
        .gap(Gap::Xs)
        .align(Align::Center)
        .child(chat_avatar(chat, Size::Lg))
        .child(
            Heading::new(chat.title.clone())
                .id("name")
                .level(3)
                .size(HeadingSize::Md),
        )
        .child(
            Text::new(messenger.describe(chat))
                .id("description")
                .size(Size::Sm)
                .tone(TextTone::Muted),
        );
    let notifications = Switch::new("notifications", "Notifications")
        .checked(!chat.muted)
        .on_checked_change(move |checked, _, cx| {
            Messenger::change(cx, |messenger, cx| {
                messenger.update_chat(&id, cx, |chat| chat.muted = !checked);
            });
        });
    Stack::new()
        .gap(Gap::Md)
        .child(summary)
        .children(details(chat))
        .when(chat.kind != ChatKind::Saved, |this| {
            this.child(div().child(notifications))
        })
        .when(chat.kind == ChatKind::Group, |this| {
            this.child(members(chat))
        })
        .children(shared(messenger.list(&chat.id)))
}
