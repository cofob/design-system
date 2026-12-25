use cofob_design_system::{
    Button, Drawer, EmptyState, Gap, List, ListItem, ProseSize, Side, Size, Stack, Text, TextTone,
};
use gpui::{
    App, Context, EventEmitter, IntoElement, ParentElement as _, Render, Styled as _, Window, div,
};

use crate::{
    components::rich_text,
    store::Workspace,
    types::{Id, Note, NoteVersion},
};

/// The note has the text of an older version now.
pub struct Restored;

/// The older texts of a note, in a drawer.
pub struct Versions {
    pub note: Option<Id>,
    open: bool,
    selected: Option<Id>,
}

impl EventEmitter<Restored> for Versions {}

impl Versions {
    pub fn new() -> Self {
        Self {
            note: None,
            open: false,
            selected: None,
        }
    }

    pub fn open(&mut self, cx: &mut Context<Self>) {
        self.open = true;
        cx.notify();
    }

    pub fn close(&mut self, cx: &mut Context<Self>) {
        self.open = false;
        self.selected = None;
        cx.notify();
    }

    fn restore(&mut self, note: Id, version: &Id, cx: &mut Context<Self>) {
        let this = cx.weak_entity();
        let changed = move |cx: &mut App| {
            this.update(cx, |_, cx| cx.emit(Restored)).ok();
        };
        Workspace::restore_version_with_undo(note, version, changed, cx);
        self.close(cx);
    }

    fn text(&self, note: &Note, version: &NoteVersion, cx: &mut Context<Self>) -> Stack {
        let (id, selected) = (note.id.clone(), version.id.clone());
        let restore = Button::new("restore", "Restore this version")
            .size(Size::Sm)
            .on_click(cx.listener(move |this, _, _, cx| {
                this.restore(id.clone(), &selected, cx);
            }));
        let text = rich_text(format!("version {}", version.id), &version.body, cx)
            .size(ProseSize::Full)
            .heading_offset(1);
        Stack::new().child(div().flex().child(restore)).child(text)
    }
}

impl Render for Versions {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let this = cx.weak_entity();
        let drawer = Drawer::new("versions", "Versions")
            .side(Side::Right)
            .open(self.open)
            .on_open_change(move |open, _, cx| {
                if !open {
                    this.update(cx, |this, cx| this.close(cx)).ok();
                }
            });
        let workspace = Workspace::get(cx);
        let note = self.note.as_ref().and_then(|id| workspace.note(id));
        let Some(note) = note.filter(|_| self.open).cloned() else {
            return drawer;
        };
        if note.versions.is_empty() {
            let text = "A change adds a version if the last change was more than five minutes ago.";
            return drawer.child(EmptyState::new("No older versions").description(text));
        }
        let format = workspace.format();
        let items = note.versions.iter().map(|version| {
            let id = version.id.clone();
            let author = &workspace.person(&version.author).name;
            let item = ListItem::new(id.clone(), format.date_time(version.at))
                .description(format!("{author}: {}", version.title));
            let selected = self.selected.as_ref() == Some(&id);
            let item = if selected {
                item.trailing("Shown")
            } else {
                item
            };
            let this = cx.weak_entity();
            item.on_click(move |_, _, cx| {
                this.update(cx, |this, cx| {
                    this.selected = Some(id.clone());
                    cx.notify();
                })
                .ok();
            })
        });
        let list = List::new("versions").label("Versions").items(items);
        let version = self.selected.as_ref();
        let version = version.and_then(|id| note.versions.iter().find(|item| item.id == *id));
        let content = Stack::new().gap(Gap::Lg).child(list);
        drawer.child(match version.cloned() {
            Some(version) => content.child(self.text(&note, &version, cx)),
            None => content.child(Text::new("Select a version to read it.").tone(TextTone::Muted)),
        })
    }
}
