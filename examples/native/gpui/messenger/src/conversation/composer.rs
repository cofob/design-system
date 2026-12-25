use std::time::Duration;

use cofob_design_system::{
    Attachment, AttachmentList, ButtonVariant, DropdownMenu, Icon, IconButton, MenuItem,
    MessageComposer, MessageFile, MessageQuote, MessageSuggestion, MessageSuggestions, Side, Stack,
    TextEvent, TextMark, TextareaState, Toast, Tone, VoiceRecorder,
};
use gpui::{
    AnyElement, App, AppContext as _, Context, Entity, IntoElement, ParentElement as _,
    PathPromptOptions, Render, SharedString, Task, Window, prelude::FluentBuilder as _,
};

use super::{
    message_menu::can_edit,
    uploads::{self, Upload},
};
use crate::{
    data::{
        emoji::all_emoji,
        people::{ME, find_person},
    },
    format::{author_name, summarize},
    icons,
    media::recorder::Recorder,
    store::{Dialog, Messenger},
    types::{Chat, ChatKind, Content, Id, Message},
};

pub struct Composer {
    pub(super) chat: Id,
    pub(super) input: Entity<TextareaState>,
    pub(super) emoji_open: bool,
    uploads: Vec<Upload>,
    next_upload: usize,
    /// The message that the user changes.
    editing: Option<Id>,
    /// The draft waits here while the user changes a message.
    kept: SharedString,
    recorder: Option<Recorder>,
    draft_timer: Option<Task<()>>,
}

impl Composer {
    pub fn new(chat: &Chat, window: &mut Window, cx: &mut Context<Self>) -> Self {
        let input = cx
            .new(|cx| TextareaState::new(window, cx).default_value(chat.draft.clone(), window, cx));
        input.update(cx, |input, cx| input.move_to_end(cx));
        cx.subscribe(&input, |this, _, event, cx| {
            if matches!(event, TextEvent::Change) {
                this.save_draft_later(cx);
                cx.notify();
            }
        })
        .detach();
        cx.on_release(|this, cx| this.save_draft(cx)).detach();
        cx.observe(&Messenger::global(cx), |_, _, cx| cx.notify())
            .detach();
        Self {
            chat: chat.id.clone(),
            input,
            emoji_open: false,
            uploads: Vec::new(),
            next_upload: 0,
            editing: None,
            kept: SharedString::default(),
            recorder: None,
            draft_timer: None,
        }
    }

    pub fn focus(&self, window: &mut Window, cx: &mut Context<Self>) {
        self.input.update(cx, |input, cx| input.focus(window, cx));
    }

    pub(super) fn set_emoji_open(&mut self, open: bool, cx: &mut Context<Self>) {
        self.emoji_open = open;
        cx.notify();
    }

    fn save_draft_later(&mut self, cx: &mut Context<Self>) {
        let timer = cx.background_executor().timer(Duration::from_millis(400));
        self.draft_timer = Some(cx.spawn(async move |this, cx| {
            timer.await;
            this.update(cx, |this, cx| this.save_draft(cx)).ok();
        }));
    }

    fn save_draft(&self, cx: &mut App) {
        // The text of a change is not a draft.
        let draft = match self.editing {
            Some(_) => self.kept.clone(),
            None => self.input.read(cx).value(cx),
        };
        Messenger::change(cx, |messenger, cx| {
            if messenger
                .chat(&self.chat)
                .is_some_and(|chat| chat.draft != draft)
            {
                messenger.update_chat(&self.chat, cx, |chat| chat.draft = draft);
            }
        });
    }

    fn set_text(&self, text: SharedString, window: &mut Window, cx: &mut Context<Self>) {
        self.input.update(cx, |input, cx| {
            input.set_value(text, window, cx);
            input.move_to_end(cx);
        });
    }

    pub fn edit(&mut self, message: &Message, window: &mut Window, cx: &mut Context<Self>) {
        if self.editing.is_none() {
            self.kept = self.input.read(cx).value(cx);
        }
        self.editing = Some(message.id.clone());
        let text = message.content.text.clone().unwrap_or_default();
        self.set_text(text, window, cx);
        self.focus(window, cx);
        cx.notify();
    }

    /// Goes back to the draft.
    fn stop_editing(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        self.editing = None;
        let draft = std::mem::take(&mut self.kept);
        self.set_text(draft, window, cx);
        cx.notify();
    }

    fn edit_last(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        let list = Messenger::get(cx).list(&self.chat);
        let last = list.iter().rfind(|message| message.author == ME).cloned();
        if let Some(last) = last.filter(|last| can_edit(last) && self.uploads.is_empty()) {
            self.edit(&last, window, cx);
        }
    }

    fn cancel_reply(&self, cx: &mut Context<Self>) {
        Messenger::change(cx, |messenger, cx| {
            messenger.update_chat(&self.chat, cx, |chat| chat.reply_to = None);
        });
    }

    fn escape(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        if self.editing.is_some() {
            self.stop_editing(window, cx);
        } else {
            self.cancel_reply(cx);
        }
    }

    fn add_files(&mut self, files: Vec<MessageFile>, cx: &mut Context<Self>) {
        let mut too_large = false;
        for file in files {
            self.next_upload += 1;
            match Upload::new(self.next_upload, file) {
                Ok(upload) => self.uploads.extend(upload),
                Err(()) => too_large = true,
            }
        }
        if too_large {
            warn("The limit for a file is 25 MB", cx);
        }
        cx.notify();
    }

    /// Opens the dialog of the system.
    fn choose_files(&self, cx: &mut Context<Self>) {
        let paths = cx.prompt_for_paths(PathPromptOptions {
            files: true,
            directories: false,
            multiple: true,
            prompt: Some("Attach".into()),
        });
        cx.spawn(async move |this, cx| {
            let result = paths.await;
            this.update(cx, |this, cx| match result {
                Ok(Ok(Some(paths))) => {
                    let files = paths.into_iter().map(MessageFile::Path);
                    this.add_files(files.collect(), cx);
                }
                Ok(Err(_)) => warn("The system cannot open its file dialog", cx),
                Ok(Ok(None)) | Err(_) => {}
            })
            .ok();
        })
        .detach();
    }

    fn send(
        &mut self,
        text: SharedString,
        window: &mut Window,
        cx: &mut Context<Self>,
    ) -> Task<bool> {
        let chat = self.chat.clone();
        if let Some(id) = self.editing.clone() {
            Messenger::change(cx, |messenger, cx| messenger.edit(&chat, &id, text, cx));
            self.stop_editing(window, cx);
            // The field has the draft again.
            return Task::ready(false);
        }
        let text = Some(text).filter(|text| !text.is_empty());
        self.draft_timer = None;
        if self.uploads.is_empty() {
            let content = Content {
                text,
                ..Content::default()
            };
            Messenger::change(cx, |messenger, cx| messenger.send(&chat, content, cx));
            return Task::ready(true);
        }
        let folder = Messenger::get(cx).files_folder();
        let uploads = self.uploads.clone();
        let saved = cx.background_spawn(async move { uploads::save(&uploads, &folder) });
        cx.spawn(async move |this, cx| {
            let content = saved.await;
            this.update(cx, |this, cx| {
                let Ok(content) = content else {
                    warn("The files could not be saved", cx);
                    return false;
                };
                this.uploads.clear();
                let content = Content { text, ..content };
                Messenger::change(cx, |messenger, cx| messenger.send(&chat, content, cx));
                cx.notify();
                true
            })
            .unwrap_or(false)
        })
    }

    /// The microphone is used only after a press on the button.
    fn start_recording(&mut self, cx: &mut Context<Self>) {
        self.recorder = Some(Recorder::start(Messenger::get(cx).options.devices));
        cx.spawn(async move |this, cx| {
            loop {
                cx.background_executor()
                    .timer(Duration::from_millis(100))
                    .await;
                let recording = this.update(cx, |this, cx| {
                    cx.notify();
                    this.recorder.is_some()
                });
                if !recording.unwrap_or(false) {
                    return;
                }
            }
        })
        .detach();
        cx.notify();
    }

    fn send_recording(&mut self, cx: &mut Context<Self>) {
        let Some(recorder) = self.recorder.take() else {
            return;
        };
        let folder = Messenger::get(cx).files_folder();
        if let Some(voice) = recorder.finish(&folder) {
            let content = Content {
                voice: Some(voice),
                ..Content::default()
            };
            Messenger::change(cx, |messenger, cx| messenger.send(&self.chat, content, cx));
        }
        cx.notify();
    }

    fn attach_menu(&self, chat: &Chat, cx: &mut Context<Self>) -> DropdownMenu {
        let button = IconButton::new("attach", "Attach")
            .icon(Icon::new(icons::PAPERCLIP))
            .variant(ButtonVariant::Ghost);
        let this = cx.weak_entity();
        DropdownMenu::new("attach-menu", button)
            .placement(Side::Top)
            .item(MenuItem::new("file", "Photo, video, or file").icon(icons::FILE))
            .when(chat.kind == ChatKind::Group, |menu| {
                menu.item(MenuItem::new("poll", "Poll").icon(icons::CHART_NO_AXES_COLUMN))
            })
            .item(MenuItem::new("place", "Place").icon(icons::MAP_PIN))
            .item(MenuItem::new("contact", "Contact").icon(icons::CONTACT))
            .item(
                MenuItem::new("format", "Format text")
                    .icon(icons::TYPE)
                    .submenu([
                        MenuItem::new("bold", "Bold").shortcut("mod+b"),
                        MenuItem::new("italic", "Italic").shortcut("mod+i"),
                        MenuItem::new("strike", "Strikethrough").shortcut("mod+shift+x"),
                        MenuItem::new("code", "Code").shortcut("mod+shift+m"),
                    ]),
            )
            .on_select(move |action, window, cx| {
                this.update(cx, |this, cx| this.attach(action, window, cx))
                    .ok();
            })
    }

    fn attach(&mut self, action: &str, window: &mut Window, cx: &mut Context<Self>) {
        let mark = match action {
            "bold" => Some(TextMark::Bold),
            "italic" => Some(TextMark::Italic),
            "strike" => Some(TextMark::Strikethrough),
            "code" => Some(TextMark::Code),
            _ => None,
        };
        if let Some(mark) = mark {
            self.input.update(cx, |input, cx| {
                input.focus(window, cx);
                input.toggle_text_mark(mark, window, cx);
            });
            return;
        }
        let chat = self.chat.clone();
        let dialog = match action {
            "poll" => Dialog::Poll { chat },
            "place" => Dialog::Place { chat },
            "contact" => Dialog::Contact { chat },
            _ => {
                self.choose_files(cx);
                return;
            }
        };
        Messenger::change(cx, |messenger, cx| messenger.open_dialog(dialog, cx));
    }

    /// The message that the user changes or answers, and the files.
    fn header(&self, chat: &Chat, cx: &mut Context<Self>) -> Option<AnyElement> {
        let messenger = Messenger::get(cx);
        let this = cx.weak_entity();
        let editing = self.editing.as_ref();
        let editing = editing.and_then(|id| messenger.message(&chat.id, id));
        let reply = chat.reply_to.as_ref();
        let reply = reply.and_then(|id| messenger.message(&chat.id, id));
        let quote = match (editing, reply) {
            (Some(message), _) => Some(
                MessageQuote::new("editing", "Edit message", summarize(message))
                    .remove_label("Cancel editing"),
            ),
            (None, Some(message)) => Some(
                MessageQuote::new("reply", author_name(chat, message), summarize(message))
                    .remove_label("Cancel reply"),
            ),
            (None, None) => None,
        };
        let quote = quote.map(|quote| {
            quote.on_remove(move |window, cx| {
                this.update(cx, |this, cx| this.escape(window, cx)).ok();
            })
        });
        let files = (!self.uploads.is_empty()).then(|| {
            let items = self.uploads.iter().map(|upload| {
                let item =
                    Attachment::new(upload.id.clone(), upload.name.clone()).size(upload.size);
                match upload.thumbnail() {
                    Some(thumbnail) => item.thumbnail(thumbnail),
                    None => item,
                }
            });
            let this = cx.weak_entity();
            AttachmentList::new("uploads", items).on_remove(move |id, _, cx| {
                this.update(cx, |this, cx| {
                    this.uploads.retain(|upload| upload.id != *id);
                    cx.notify();
                })
                .ok();
            })
        });
        (quote.is_some() || files.is_some()).then(|| {
            Stack::new()
                .gap(cofob_design_system::Gap::Xs)
                .children(quote)
                .children(files)
                .into_any_element()
        })
    }
}

fn warn(title: &'static str, cx: &mut App) {
    let toast = Toast::new(title).tone(Tone::Warning);
    Messenger::change(cx, |messenger, cx| messenger.show_toast(toast, cx));
}

/// The members of the chat after @.
fn people(chat: &Chat) -> MessageSuggestions {
    let members: Vec<_> = chat
        .members
        .iter()
        .filter_map(|member| find_person(&member.id))
        .collect();
    MessageSuggestions::new("@", "People", move |query| {
        let query = query.to_lowercase();
        members
            .iter()
            .filter(|person| {
                let words = format!("{} {}", person.name, person.username);
                words.to_lowercase().contains(&query)
            })
            .map(|person| {
                let name = format!("@{}", person.username);
                MessageSuggestion::new(person.id, person.name)
                    .description(name.clone())
                    .text(name)
            })
            .collect()
    })
}

/// The emoji after a colon and two letters.
fn emoji() -> MessageSuggestions {
    MessageSuggestions::new(":", "Emoji", |query| {
        if query.chars().count() < 2 {
            return Vec::new();
        }
        let query = query.to_lowercase();
        all_emoji()
            .filter(|emoji| {
                let words = format!("{} {}", emoji.label, emoji.keywords);
                words.to_lowercase().contains(&query)
            })
            .take(6)
            .map(|emoji| {
                MessageSuggestion::new(emoji.id, emoji.label.clone())
                    .leading(emoji.id)
                    .text(emoji.id)
            })
            .collect()
    })
}

impl Render for Composer {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let this = cx.weak_entity();
        if let Some(recorder) = &self.recorder {
            let cancel = this.clone();
            return VoiceRecorder::new("recorder", recorder.state())
                .on_cancel(move |window, cx| {
                    cancel
                        .update(cx, |this, cx| {
                            this.recorder = None;
                            this.focus(window, cx);
                            cx.notify();
                        })
                        .ok();
                })
                .on_send(move |window, cx| {
                    this.update(cx, |this, cx| {
                        this.send_recording(cx);
                        this.focus(window, cx);
                    })
                    .ok();
                })
                .into_any_element();
        }
        let Some(chat) = Messenger::get(cx).chat(&self.chat).cloned() else {
            return gpui::Empty.into_any_element();
        };
        let editing = self.editing.is_some();
        let empty = self.input.read(cx).value(cx).trim().is_empty() && self.uploads.is_empty();
        let mut composer = MessageComposer::new(&self.input)
            .send_label(if editing { "Save" } else { "Send" })
            .formatting(true)
            .suggestions(people(&chat))
            .suggestions(emoji())
            .allow_empty(!self.uploads.is_empty());
        if let Some(header) = self.header(&chat, cx) {
            composer = composer.header(header);
        }
        if !editing {
            let this = this.clone();
            composer =
                composer
                    .action(self.attach_menu(&chat, cx))
                    .on_files(move |files, _, cx| {
                        this.update(cx, |this, cx| this.add_files(files, cx)).ok();
                    });
        }
        composer = composer.action(self.emoji_popover(cx));
        if empty {
            let button = IconButton::new("voice", "Voice message")
                .icon(Icon::new(icons::MIC))
                .variant(ButtonVariant::Ghost)
                .on_click(cx.listener(|this, _, _, cx| this.start_recording(cx)));
            composer = composer.action(button);
        }
        if !editing {
            let this = this.clone();
            composer = composer.on_arrow_up(move |window, cx| {
                this.update(cx, |this, cx| this.edit_last(window, cx)).ok();
            });
        }
        if editing || chat.reply_to.is_some() {
            let this = this.clone();
            composer = composer.on_escape(move |window, cx| {
                this.update(cx, |this, cx| this.escape(window, cx)).ok();
            });
        }
        composer
            .on_send_async(move |text, window, cx| {
                this.update(cx, |this, cx| this.send(text, window, cx))
                    .unwrap_or_else(|_| Task::ready(false))
            })
            .into_any_element()
    }
}
