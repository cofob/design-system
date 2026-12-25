use cofob_design_system::{Avatar, Size};

use crate::{
    data::{
        media::picture,
        people::{ME, find_person},
    },
    types::{Chat, ChatKind},
};

/// A picture or the first letters. A person who is online has a dot.
pub fn chat_avatar(chat: &Chat, size: Size) -> Avatar {
    let person = chat.members.first().and_then(|one| find_person(&one.id));
    let online = chat.kind == ChatKind::Person && person.is_some_and(|person| person.online());
    let avatar = Avatar::new(chat.title.clone())
        .id(format!("avatar {}", chat.id))
        .alt("")
        .size(size)
        .badge(online)
        .badge_label("Online");
    match &chat.image {
        Some(image) => avatar.image(picture(image)),
        None => avatar,
    }
}

pub fn person_avatar(id: &str) -> Avatar {
    let person = find_person(id);
    Avatar::new(person.map_or("", |person| person.name))
        .id(format!("person {id}"))
        .alt("")
        .size(Size::Sm)
        .badge(id != ME && person.is_some_and(|person| person.online()))
        .badge_label("Online")
}
