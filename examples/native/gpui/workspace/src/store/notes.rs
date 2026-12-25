use cofob_design_system::Toast;
use gpui::{App, SharedString};
use jiff::SignedDuration;

use super::Workspace;
use crate::types::{Id, Note, NoteVersion, YOU};

/// The time without changes after which the next change of a note makes a new version.
const VERSION_GAP: SignedDuration = SignedDuration::from_mins(5);

impl Workspace {
    pub fn note(&self, id: &str) -> Option<&Note> {
        self.data.notes.iter().find(|note| note.id == id)
    }

    /// The notes, the last changed first.
    pub fn latest_notes(&self) -> Vec<&Note> {
        let mut notes: Vec<&Note> = self.data.notes.iter().collect();
        notes.sort_by_key(|note| std::cmp::Reverse(note.updated_at));
        notes
    }

    pub fn add_note(&mut self) -> Id {
        let id = self.create_id();
        self.data.notes.insert(
            0,
            Note {
                id: id.clone(),
                title: "".into(),
                body: "".into(),
                tags: Vec::new(),
                author: YOU.into(),
                updated_at: self.now(),
                versions: Vec::new(),
            },
        );
        id
    }

    pub fn update_note(
        &mut self,
        id: &str,
        title: SharedString,
        body: SharedString,
        tags: Vec<SharedString>,
    ) {
        let now = self.now();
        let Some(note) = self.note(id) else {
            return;
        };
        if (&note.title, &note.body, &note.tags) == (&title, &body, &tags) {
            return;
        }
        let has_text = !(note.title.is_empty() && note.body.is_empty());
        if has_text && now.duration_since(note.updated_at) > VERSION_GAP {
            self.keep_version(id);
        }
        self.write_note(id, title, body);
        if let Some(note) = self.data.notes.iter_mut().find(|note| note.id == id) {
            note.tags = tags;
        }
    }

    fn write_note(&mut self, id: &str, title: SharedString, body: SharedString) {
        let now = self.now();
        if let Some(note) = self.data.notes.iter_mut().find(|note| note.id == id) {
            note.title = title;
            note.body = body;
            note.author = YOU.into();
            note.updated_at = now;
        }
    }

    /// Returns the version with the text from before.
    fn keep_version(&mut self, id: &str) -> Id {
        let version = self.create_id();
        if let Some(note) = self.data.notes.iter_mut().find(|note| note.id == id) {
            let old = NoteVersion {
                id: version.clone(),
                at: note.updated_at,
                author: note.author.clone(),
                title: note.title.clone(),
                body: note.body.clone(),
            };
            note.versions.insert(0, old);
        }
        version
    }

    /// The text from before becomes a version too. Returns it for undo.
    pub fn restore_version(&mut self, id: &str, version: &str) -> Option<Id> {
        let versions = &self.note(id)?.versions;
        let version = versions.iter().find(|item| item.id == version)?.clone();
        let replaced = self.keep_version(id);
        self.write_note(id, version.title, version.body);
        Some(replaced)
    }

    pub fn delete_note(id: &str, cx: &mut App) {
        Self::change(cx, |workspace, cx| {
            let notes = &mut workspace.data.notes;
            let Some(index) = notes.iter().position(|note| note.id == id) else {
                return;
            };
            let note = notes.remove(index);
            workspace.show_deleted(
                "Note deleted",
                move |workspace| {
                    let index = index.min(workspace.data.notes.len());
                    workspace.data.notes.insert(index, note);
                },
                cx,
            );
        });
    }

    /// The handler runs after the restore and after its undo.
    pub fn restore_version_with_undo(
        id: Id,
        version: &str,
        on_change: impl Fn(&mut App) + 'static,
        cx: &mut App,
    ) {
        let replaced = Self::change(cx, |workspace, _| workspace.restore_version(&id, version));
        if let Some(replaced) = replaced {
            cx.defer({
                let toast_id = id.clone();
                move |cx| {
                    on_change(cx);
                    let toast = Toast::new("Version restored").action("Undo", move |_, cx| {
                        Self::change(cx, |workspace, _| {
                            workspace.restore_version(&toast_id, &replaced);
                        });
                        on_change(cx);
                    });
                    Self::toast(toast, cx);
                }
            });
        }
    }
}
