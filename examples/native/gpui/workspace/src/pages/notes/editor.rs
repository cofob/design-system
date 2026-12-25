use std::time::Duration;

use cofob_design_system::{
    RichTextEditor, RichTextFormat, RichTextToolbarItem, Size, Stack, TagsInput, TagsInputChange,
    TagsInputState, Text, TextEvent, TextField, TextFieldState, TextTone, TextareaState, Toast,
    Tone,
};
use gpui::{
    App, AppContext as _, Context, Entity, IntoElement, ParentElement as _, PathPromptOptions,
    Render, Task, Window,
};

use crate::{
    icons,
    pages::{text_area, text_field},
    store::{Workspace, files},
    types::{FileKind, Id, Note},
};

const SAVE_DELAY: Duration = Duration::from_millis(600);

/// The fields of a note. It saves shortly after the last change.
pub struct NoteEditor {
    id: Id,
    title: Entity<TextFieldState>,
    tags: Entity<TagsInputState>,
    body: Entity<TextareaState>,
    timer: Option<Task<()>>,
}

impl NoteEditor {
    pub fn new(note: &Note, window: &mut Window, cx: &mut Context<Self>) -> Self {
        let title = text_field(note.title.clone(), window, cx);
        cx.subscribe(&title, Self::text_changed).detach();
        let body = text_area(note.body.clone(), window, cx);
        cx.subscribe(&body, Self::text_changed).detach();
        let tags = note.tags.clone();
        let tags = cx.new(|cx| TagsInputState::new(window, cx).default_value(tags));
        cx.subscribe(&tags, |this, _, _: &TagsInputChange, cx| this.changed(cx))
            .detach();
        cx.on_release(|this, cx| {
            if this.timer.is_some() {
                this.save(cx);
            }
        })
        .detach();
        Self {
            id: note.id.clone(),
            title,
            tags,
            body,
            timer: None,
        }
    }

    pub fn focus(&self, window: &mut Window, cx: &mut App) {
        self.title.update(cx, |title, cx| title.focus(window, cx));
    }

    fn text_changed<T: 'static>(
        &mut self,
        _: Entity<T>,
        event: &TextEvent,
        cx: &mut Context<Self>,
    ) {
        if matches!(event, TextEvent::Change) {
            self.changed(cx);
        }
    }

    fn changed(&mut self, cx: &mut Context<Self>) {
        let timer = cx.background_executor().timer(SAVE_DELAY);
        self.timer = Some(cx.spawn(async move |this, cx| {
            timer.await;
            this.update(cx, |this, cx| {
                this.save(cx);
                if let Some(timer) = this.timer.take() {
                    timer.detach();
                }
                cx.notify();
            })
            .ok();
        }));
        cx.notify();
    }

    fn save(&self, cx: &mut App) {
        let title = self.title.read(cx).value(cx).trim().to_string();
        let body = self.body.read(cx).value(cx);
        let tags = self.tags.read(cx).value().to_vec();
        Workspace::change(cx, |workspace, _| {
            workspace.update_note(&self.id, title.into(), body, tags);
        });
    }

    /// Adds a picture to the files and shows it in the note.
    fn insert_picture(body: Entity<TextareaState>, window: &mut Window, cx: &mut App) {
        let paths = cx.prompt_for_paths(PathPromptOptions {
            files: true,
            directories: false,
            multiple: false,
            prompt: Some("Insert".into()),
        });
        let folder = Workspace::get(cx).files_folder();
        window
            .spawn(cx, async move |cx| {
                let Ok(Ok(Some(paths))) = paths.await else {
                    return;
                };
                let Some(path) = paths.into_iter().next() else {
                    return;
                };
                let copy = cx.background_spawn(async move { files::copy(&folder, &path) });
                let copy = copy.await;
                cx.update(|window, cx| match copy {
                    Ok(copy) if copy.kind() == FileKind::Image => {
                        let name = copy.name();
                        let id = Workspace::change(cx, |workspace, _| workspace.add_file(copy));
                        body.update(cx, |body, cx| {
                            body.insert(format!("![{name}](files/{id})"), window, cx);
                        });
                    }
                    _ => {
                        let toast = Toast::new("This file is not a picture").tone(Tone::Danger);
                        Workspace::toast(toast, cx);
                    }
                })
                .ok();
            })
            .detach();
    }
}

impl Render for NoteEditor {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        use RichTextFormat::{Bold, BulletList, Code, Heading, Italic, Link, OrderedList};
        let body = self.body.clone();
        let picture =
            RichTextToolbarItem::button("Insert picture", icons::IMAGE_PLUS, move |window, cx| {
                Self::insert_picture(body.clone(), window, cx);
            });
        let toolbar = [
            vec![RichTextToolbarItem::Undo, RichTextToolbarItem::Redo],
            vec![Heading.into()],
            vec![Bold.into(), Italic.into(), Code.into(), Link.into()],
            vec![BulletList.into(), OrderedList.into()],
            vec![picture],
        ];
        let state = if self.timer.is_some() {
            "Saving"
        } else {
            "Saved on this device"
        };
        Stack::new()
            .child(TextField::new(&self.title).label("Title"))
            .child(TagsInput::new(&self.tags).label("Tags"))
            .child(
                RichTextEditor::new(&self.body)
                    .label("Text")
                    .toolbar(toolbar)
                    .rows(16),
            )
            .child(
                Text::new(state)
                    .id("saved")
                    .size(Size::Sm)
                    .tone(TextTone::Muted),
            )
    }
}
