//! What the bubble of a message shows.

use std::{
    path::{Path, PathBuf},
    rc::Rc,
};

use cofob_design_system::{
    Attachment, AttachmentList, AudioPlayer, Avatar, Icon, Lightbox, LinkPreview, List, ListItem,
    Markdown, MarkdownFeatures, MediaGrid, MediaGridVariant, MediaItem, MessageQuote, Poll,
    PollOption, ProseSize, Reaction, Reactions, ResponsiveImage, Size, StickerPlayback, Text,
    TextTone, Theme, Toast, Tone, VideoPlayer, length,
};
use gpui::{
    AnyElement, App, Div, InteractiveElement as _, IntoElement, ObjectFit, ParentElement as _,
    Role, SharedString, StatefulInteractiveElement as _, Styled as _, StyledImage as _, Window,
    div, img, prelude::FluentBuilder as _,
};

use super::sticker_picture;
use crate::{
    data::{
        emoji::emoji_label,
        media::{media, picture},
        people::{ME, find_person, first_name},
        stickers::find_sticker,
    },
    format::{author_name, is_large_emoji, link_names, summarize},
    icons,
    links::{SCHEME, chat_link, open_link},
    media::player::Player,
    store::{Dialog, Messenger},
    types::{self, Chat, FileItem, Id, Link, Message, Photo, Video, Voice},
};

/// A short text without marks needs no Markdown.
fn has_marks(text: &str) -> bool {
    let line = |line: &str| {
        let line = line.trim_start();
        let number = line.trim_start_matches(|char: char| char.is_ascii_digit());
        line.starts_with(['-', '+'])
            || (number.len() < line.len() && number.starts_with(['.', ')']))
    };
    text.contains(['*', '_', '~', '`', '#', '>', '[', ']', '|', '<', '\\', '@'])
        || ["http:", "https:", "www.", "\n\n"]
            .iter()
            .any(|mark| text.contains(mark))
        || text.lines().any(line)
}

fn message_text(text: &SharedString) -> AnyElement {
    if !has_marks(text) {
        return div().child(text.clone()).into_any_element();
    }
    Markdown::new("text", link_names(text))
        .size(ProseSize::Full)
        .breaks(true)
        .features(MarkdownFeatures {
            tables: false,
            footnotes: false,
            images: false,
            ..MarkdownFeatures::default()
        })
        .link_protocols(["http", "https", "mailto", "tel", SCHEME])
        .on_link_click(|url, _, cx| open_link(url, cx))
        .into_any_element()
}

/// Photos in equal squares.
pub fn photo_grid(photos: &[Photo]) -> Lightbox {
    let items: Vec<MediaItem> = photos
        .iter()
        .map(|photo| MediaItem::new(picture(&photo.src), photo.alt.clone()))
        .collect();
    let photos = photos.to_vec();
    Lightbox::new("photos", items).content(move |links, window, cx| {
        let pictures = photos.iter().enumerate().map(|(index, photo)| {
            let image = img(picture(&photo.src)).size_full();
            let square = div().w_full().aspect_ratio(1.);
            let square = square.child(image.object_fit(ObjectFit::Cover));
            links.link(index, square, window, cx)
        });
        let pictures: Vec<AnyElement> = pictures.collect();
        pictures.into_iter().fold(
            MediaGrid::new("grid").variant(MediaGridVariant::Tiles),
            MediaGrid::child,
        )
    })
}

/// A picture as wide as its place.
fn photo(photo: &Photo) -> Lightbox {
    let item = MediaItem::new(picture(&photo.src), photo.alt.clone());
    let photo = photo.clone();
    Lightbox::new("photo", [item]).content(move |links, window, cx| {
        let ratio = photo.width as f32 / photo.height.max(1) as f32;
        let image =
            ResponsiveImage::new(picture(&photo.src), photo.alt.clone()).aspect_ratio(ratio);
        links.link(0, image, window, cx)
    })
}

/// Media have no width of their own, and a bubble is as wide as its content.
fn wide(width: f32, element: impl IntoElement) -> Div {
    div().w(length(width)).max_w_full().child(element)
}

/// The player of the system opens files, so the video of the program needs one.
fn video_file(src: &str, cx: &App) -> Option<PathBuf> {
    let Some(name) = src.strip_prefix("media/") else {
        return Some(src.into());
    };
    let folder = Messenger::get(cx).files_folder();
    let file = folder.join(name);
    if !file.exists() {
        std::fs::create_dir_all(&folder).ok()?;
        std::fs::write(&file, media(src)?).ok()?;
    }
    Some(file)
}

fn video_player(video: &Video) -> VideoPlayer {
    let src = video.src.clone();
    let player = VideoPlayer::new("video", PathBuf::from(src.as_ref()), video.label.clone())
        .on_play(move |_, _, cx| {
            if let Some(file) = video_file(&src, cx) {
                cx.open_with_system(&file);
            }
        });
    // Only the video of the first data has a picture.
    if video.src.starts_with("media/") {
        player.poster(picture("media/boat.webp"))
    } else {
        player
    }
}

fn voice_player(id: &Id, voice: &Voice, cx: &App) -> AudioPlayer {
    let playback = Player::global(cx).read(cx).playback(id, voice, cx);
    let (id, sound) = (id.clone(), voice.clone());
    AudioPlayer::new("voice", playback)
        .waveform(voice.waveform.as_slice())
        .on_action(move |action, _, cx| {
            let player = Player::global(cx);
            if !player.update(cx, |player, cx| player.act(&id, &sound, action, cx)) {
                let toast = Toast::new("The sound cannot play").tone(Tone::Danger);
                Messenger::change(cx, |messenger, cx| messenger.show_toast(toast, cx));
            }
        })
}

pub fn file_list(files: &[FileItem]) -> AttachmentList {
    let items = files.iter().map(|file| {
        let item = Attachment::new(file.id.clone(), file.name.clone()).size(file.size);
        match file.src.clone() {
            Some(src) => {
                item.on_click(move |_, _, cx| cx.open_with_system(Path::new(src.as_ref())))
            }
            None => item,
        }
    });
    AttachmentList::new("files", items)
}

fn sticker(id: &Id, window: &Window, cx: &mut App) -> AnyElement {
    let label = find_sticker(id).map_or("", |(_, sticker)| sticker.label);
    let side = length(160. * Theme::current(window, cx).metrics.density_scale);
    let side = side.to_pixels(window.rem_size());
    let open = id.clone();
    div()
        .id("sticker")
        .role(Role::Button)
        .aria_label(format!("{label} sticker, show source"))
        .cursor_pointer()
        .on_click(move |_, _, cx| {
            let dialog = Dialog::Sticker { id: open.clone() };
            Messenger::change(cx, |messenger, cx| messenger.open_dialog(dialog, cx));
        })
        .child(sticker_picture(id, side, StickerPlayback::Auto, cx))
        .into_any_element()
}

fn poll(chat: &Id, id: &Id, poll: &types::Poll) -> Poll {
    let options = poll
        .options
        .iter()
        .map(|option| PollOption::new(option.id.clone(), option.label.clone(), option.votes));
    let (chat, id) = (chat.clone(), id.clone());
    Poll::new("poll", poll.question.clone(), options)
        .multiple(poll.multiple)
        .closed(poll.closed)
        .value(poll.vote.iter().cloned())
        .on_value_change(move |votes, _, cx| {
            Messenger::change(cx, |messenger, cx| {
                messenger.vote(&chat, &id, votes.to_vec(), cx);
            });
        })
}

fn quote(chat: &Chat, id: &Id, cx: &App) -> MessageQuote {
    let Some(message) = Messenger::get(cx).message(&chat.id, id) else {
        return MessageQuote::new("quote", "Deleted message", "");
    };
    let link = chat_link(&chat.id, Some(id));
    MessageQuote::new("quote", author_name(chat, message), summarize(message))
        .on_select(move |_, cx| open_link(&link, cx))
}

pub fn link_preview(id: impl Into<gpui::ElementId>, link: &Link) -> LinkPreview {
    let preview = LinkPreview::new(id, link.title.clone())
        .href(link.href.clone())
        .description(link.description.clone())
        .site(link.site.clone())
        .external(true);
    match &link.image {
        Some(image) => preview.image(picture(image)),
        None => preview,
    }
}

fn contact(id: &Id) -> Option<List> {
    let person = find_person(id)?;
    let link = chat_link(person.id, None);
    let item = ListItem::new(person.id, person.name)
        .description(person.phone)
        .leading(Avatar::new(person.name).alt("").size(Size::Sm))
        .on_click(move |_, _, cx| open_link(&link, cx));
    Some(List::new("contact").items([item]))
}

fn reactions(chat: &Id, message: &Message) -> Reactions {
    let items = message.reactions.iter().map(|(emoji, people)| {
        let names: Vec<_> = people.iter().map(|id| first_name(id)).collect();
        Reaction::new(
            emoji.clone(),
            emoji_label(emoji),
            emoji.clone(),
            people.len(),
        )
        .selected(people.iter().any(|id| id == ME))
        .title(names.join(", "))
    });
    let (chat, id) = (chat.clone(), message.id.clone());
    Reactions::new("reactions", items).on_toggle(move |emoji, _, cx| {
        Messenger::change(cx, |messenger, cx| {
            messenger.toggle_reaction(&chat, &id, emoji, ME, cx);
        });
    })
}

pub fn message_body(
    chat_id: &Id,
    message: &Rc<Message>,
    window: &Window,
    cx: &mut App,
) -> AnyElement {
    let Some(chat) = Messenger::get(cx).chat(chat_id).cloned() else {
        return gpui::Empty.into_any_element();
    };
    let content = &message.content;
    let metrics = Theme::current(window, cx).metrics;
    let sticker = content.sticker.as_ref().map(|id| sticker(id, window, cx));
    let text = content.text.as_ref().map(|text| {
        if is_large_emoji(message) {
            div()
                .id("emoji")
                .role(Role::Image)
                .aria_label(text.clone())
                .text_size(length(48.))
                .line_height(length(58.))
                .child(text.clone())
                .into_any_element()
        } else {
            message_text(text)
        }
    });
    let from = message.forwarded_from.as_ref();
    let place = content.place.as_ref().map(|place| {
        let item = ListItem::new("place", place.name.clone())
            .description(place.address.clone())
            .icon(Icon::new(icons::MAP_PIN));
        List::new("place").items([item])
    });
    div()
        .flex()
        .flex_col()
        .min_w_0()
        .max_w_full()
        .gap(length(metrics.space_2))
        .children(from.map(|name| {
            Text::new(format!("Forwarded from {name}"))
                .id("forwarded")
                .size(Size::Sm)
                .tone(TextTone::Muted)
        }))
        .children(message.reply_to.as_ref().map(|id| quote(&chat, id, cx)))
        .children(match content.photos.as_slice() {
            [] => None,
            [one] => Some(wide(400., photo(one))),
            photos => Some(wide(320., photo_grid(photos))),
        })
        .children(
            content
                .video
                .as_ref()
                .map(|video| wide(400., video_player(video))),
        )
        .children(
            content
                .voice
                .as_ref()
                .map(|voice| wide(288., voice_player(&message.id, voice, cx))),
        )
        .when(!content.files.is_empty(), |this| {
            this.child(file_list(&content.files))
        })
        .children(sticker)
        .children(text)
        .children(
            content
                .poll
                .as_ref()
                .map(|content| poll(chat_id, &message.id, content)),
        )
        .children(content.link.as_ref().map(|link| link_preview("link", link)))
        .children(content.contact.as_ref().and_then(contact))
        .children(place)
        .when(!message.reactions.is_empty(), |this| {
            this.child(reactions(chat_id, message))
        })
        .into_any_element()
}
