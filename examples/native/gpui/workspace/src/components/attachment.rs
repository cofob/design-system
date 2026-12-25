use cofob_design_system::{
    Attachment as ListedFile, AttachmentList, AudioPlayer, CodeBlock, Figure, Lightbox, MediaItem,
    ResponsiveImage, TerminalCodeBlock, Toast, Tone, VideoPlayer,
};
use gpui::{
    AnyElement, App, AppContext as _, Context, Entity, IntoElement, ObjectFit, ParentElement as _,
    Render, Styled as _, Window, div,
};

use crate::{
    format,
    media::{
        player::Player,
        recording::{self, Command},
    },
    store::Workspace,
    types::{FileKind, StoredFile},
};

enum Content {
    Picture,
    Video,
    Sound(Entity<Player>),
    Recording(Vec<Command>),
    Text,
    /// The app cannot show the file.
    None,
}

/// The content of a file: a picture, a player, or a text.
pub struct Attachment {
    file: StoredFile,
    content: Content,
}

impl Attachment {
    pub fn new(file: &StoredFile, cx: &mut Context<Self>) -> Self {
        let content = match file.kind {
            FileKind::Image => Content::Picture,
            FileKind::Video => Content::Video,
            FileKind::Audio => {
                let player = cx.new(|cx| Player::new(file, cx));
                cx.observe(&player, |_, _, cx| cx.notify()).detach();
                Content::Sound(player)
            }
            FileKind::Recording => {
                let text = file.read().ok();
                let entries =
                    text.and_then(|text| recording::read(&String::from_utf8_lossy(&text)));
                entries.map_or(Content::None, Content::Recording)
            }
            FileKind::Text if file.text.is_some() => Content::Text,
            FileKind::Text => Content::None,
        };
        Self {
            file: file.clone(),
            content,
        }
    }

    /// A row that opens the file in another app.
    fn row(&self) -> AnyElement {
        let file = self.file.clone();
        let row = ListedFile::new(file.id.clone(), file.name.clone())
            .size(file.size)
            .on_click(move |_, _, cx| file.open(cx));
        AttachmentList::new("file", [row]).into_any_element()
    }

    fn picture(&self) -> AnyElement {
        let Some(source) = self.file.picture() else {
            return self.row();
        };
        let name = self.file.name.clone();
        Lightbox::new("picture", [MediaItem::new(source.clone(), name.clone())])
            .label(name.clone())
            .content(move |links, window, cx| {
                let picture = ResponsiveImage::new(source.clone(), name.clone())
                    .aspect_ratio(1.5)
                    .fit(ObjectFit::Contain);
                links.link(0, picture, window, cx)
            })
            .into_any_element()
    }

    fn video(&self) -> VideoPlayer {
        let file = self.file.clone();
        let path = file.path.clone().unwrap_or_default();
        // The player of the system opens files, so the video of the program becomes one.
        VideoPlayer::new("video", path, file.name.clone()).on_play(move |_, _, cx| file.open(cx))
    }

    fn sound(&self, player: &Entity<Player>, cx: &App) -> AnyElement {
        let state = player.read(cx);
        if state.failed {
            return self.row();
        }
        let player = player.clone();
        AudioPlayer::new("sound", state.playback())
            .disabled(!state.ready())
            .on_action(move |action, _, cx| {
                if !player.update(cx, |player, cx| player.act(action, cx)) {
                    let toast = Toast::new("The sound cannot play").tone(Tone::Danger);
                    Workspace::toast(toast, cx);
                }
            })
            .into_any_element()
    }
}

impl Render for Attachment {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let file = &self.file;
        let content = match &self.content {
            Content::Picture => self.picture(),
            Content::Video => self.video().into_any_element(),
            Content::Sound(player) => self.sound(player, cx),
            Content::Recording(entries) => {
                TerminalCodeBlock::new("recording", entries.iter().map(Command::entry))
                    .label(file.name.clone())
                    .into_any_element()
            }
            Content::Text => {
                let language = file.name.rsplit('.').next().unwrap_or_default().to_string();
                return CodeBlock::new("text", file.text.clone().unwrap_or_default())
                    .language(language)
                    .line_numbers(true)
                    .into_any_element();
            }
            Content::None => return self.row(),
        };
        // The name in the data can change while the file is open.
        let name = Workspace::get(cx)
            .file(&file.id)
            .map_or(file.name.clone(), |file| file.name.clone());
        let caption = format!("{name}, {}", format::bytes(file.size));
        Figure::new("attachment", div().w_full().child(content))
            .caption(caption)
            .into_any_element()
    }
}
