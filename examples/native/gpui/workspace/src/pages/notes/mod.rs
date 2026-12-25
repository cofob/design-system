mod editor;
mod links;
mod reader;
mod versions;

use cofob_design_system::{
    Button, ButtonVariant, Container, ContentsTracker, EmptyState, Gap, Heading, HeadingSize,
    Highlight, Icon, Inline, List, ListItem, Panel, SearchField, SegmentedControl, Size, Splitter,
    SplitterPane, SplitterSize, Stack, TagsInput, TagsInputChange, TagsInputState, Text, TextEvent,
    TextFieldState, TextTone,
};
use gpui::{
    AnyElement, App, AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render,
    SharedString, Styled as _, Window, div, rems,
};

use self::{editor::NoteEditor, links::note_links, reader::reader, versions::Versions};
use super::{text_field, today::author};
use crate::{
    components::{is_phone, is_wide, link, rich_text},
    icons, references,
    router::{self, Route, Router},
    store::Workspace,
    types::{Id, Note},
};

pub struct Notes {
    query: Entity<TextFieldState>,
    tags: Entity<TagsInputState>,
    note: Option<Id>,
    /// The person changes the note now.
    editor: Option<Entity<NoteEditor>>,
    versions: Entity<Versions>,
    contents: ContentsTracker,
}

impl Notes {
    pub fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        cx.observe_in(&Router::global(cx), window, |this, _, window, cx| {
            this.follow(window, cx);
        })
        .detach();
        cx.observe_in(&Workspace::global(cx), window, |this, _, window, cx| {
            this.follow(window, cx);
        })
        .detach();
        let query = text_field("", window, cx);
        cx.subscribe(&query, |_, _, event, cx| {
            if matches!(event, TextEvent::Change) {
                cx.notify();
            }
        })
        .detach();
        let tags = cx.new(|cx| TagsInputState::new(window, cx));
        cx.subscribe(&tags, |_, _, _: &TagsInputChange, cx| cx.notify())
            .detach();
        let versions = cx.new(|_| Versions::new());
        cx.subscribe_in(
            &versions,
            window,
            |this, _, _: &versions::Restored, window, cx| {
                // The editor keeps its own text, so it starts again.
                if this.editor.is_some() {
                    this.edit(window, cx);
                }
            },
        )
        .detach();
        let mut page = Self {
            query,
            tags,
            note: None,
            editor: None,
            versions,
            contents: ContentsTracker::new(),
        };
        page.follow(window, cx);
        page
    }

    /// Shows the note of the address. An empty note opens in the editor.
    fn follow(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        let id = router::current(cx).get("note");
        let note = Workspace::get(cx).note(&id);
        let (id, empty) = match note {
            Some(note) => (Some(note.id.clone()), note.body.trim().is_empty()),
            None => (None, false),
        };
        if self.note != id {
            self.note = id;
            self.editor = None;
            self.contents = ContentsTracker::new();
            self.versions.update(cx, |versions, cx| versions.close(cx));
            if empty {
                self.edit(window, cx);
                let editor = self.editor.clone();
                cx.on_next_frame(window, move |_, window, cx| {
                    if let Some(editor) = &editor {
                        editor.update(cx, |editor, cx| editor.focus(window, cx));
                    }
                });
            }
        }
        cx.notify();
    }

    fn edit(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        let id = self.note.as_ref();
        let note = id.and_then(|id| Workspace::get(cx).note(id)).cloned();
        self.editor = note.map(|note| cx.new(|cx| NoteEditor::new(&note, window, cx)));
        cx.notify();
    }

    pub fn focus_search(&self, window: &mut Window, cx: &mut App) {
        self.query.update(cx, |query, cx| query.focus(window, cx));
    }

    fn list(&self, cx: &mut Context<Self>) -> Panel {
        let query = self.query.read(cx).value(cx);
        let tags = self.tags.read(cx).value().to_vec();
        let notes = Workspace::get(cx).latest_notes().into_iter();
        let found: Vec<ListItem> = notes
            .filter(|note| tags.iter().all(|tag| note.tags.contains(tag)))
            .filter(|note| {
                references::matches(&query, &[&note.title, &references::plain_text(&note.body)])
            })
            .map(|note| {
                let id = note.id.clone();
                let title = Highlight::new(note.name(), query.trim().to_string());
                ListItem::new(id.clone(), title.id(format!("title {id}")))
                    .description(author(&id, &note.author, note.updated_at, cx))
                    .on_click(move |_, _, cx| router::open(Route::note(&id), cx))
            })
            .collect();
        let list = if found.is_empty() {
            let clear = Button::new("clear", "Clear the search")
                .variant(ButtonVariant::Secondary)
                .on_click(cx.listener(|this, _, window, cx| {
                    this.query
                        .update(cx, |query, cx| query.set_value("", window, cx));
                    this.tags
                        .update(cx, |tags, cx| tags.set_value(Vec::new(), cx));
                    cx.notify();
                }));
            EmptyState::new("No notes found")
                .action(clear)
                .into_any_element()
        } else {
            List::new("notes")
                .label("Notes")
                .items(found)
                .into_any_element()
        };
        let new = Button::new("new", "New note")
            .size(Size::Sm)
            .start_icon(Icon::new(icons::PLUS))
            .on_click(|_, _, cx| create(cx));
        let level = if self.note.is_some() { 2 } else { 1 };
        Panel::new("all-notes")
            .title("Notes")
            .heading_level(level)
            .action(new)
            .child(
                Stack::new()
                    .child(
                        SearchField::new(&self.query)
                            .accessibility_label("Search in notes")
                            .placeholder("Search in notes"),
                    )
                    .child(
                        TagsInput::new(&self.tags)
                            .label("Tags")
                            .placeholder("For example, plan"),
                    )
                    .child(list),
            )
    }

    /// The title of the note, who changed it, and the buttons.
    fn header(&self, note: &Note, window: &Window, cx: &mut Context<Self>) -> Stack {
        let editing = self.editor.is_some();
        let all = is_phone(window).then(|| div().child(link("all", "All notes", "/notes")));
        let changed = author(&note.id, &note.author, note.updated_at, cx);
        let tags = note.tags.iter().map(|tag| {
            cofob_design_system::Tag::new(SharedString::from(format!("tag {tag}")), tag.clone())
        });
        let tags =
            (!editing && !note.tags.is_empty()).then(|| Inline::new().gap(Gap::Xs).children(tags));
        let mode = SegmentedControl::new("mode", "Mode")
            .label_hidden(true)
            .size(Size::Sm)
            .options([("read", "Read"), ("edit", "Edit")])
            .value(if editing { "edit" } else { "read" })
            .on_value_change(cx.listener(|this, mode: &SharedString, window, cx| {
                if mode == "edit" {
                    this.edit(window, cx);
                } else {
                    this.editor = None;
                    cx.notify();
                }
            }));
        let versions = self.versions.clone();
        let versions = Button::new("versions", "Versions")
            .variant(ButtonVariant::Secondary)
            .size(Size::Sm)
            .start_icon(Icon::new(icons::HISTORY))
            .on_click(move |_, _, cx| versions.update(cx, Versions::open));
        let id = note.id.clone();
        let delete = Button::new("delete", "Delete")
            .variant(ButtonVariant::Ghost)
            .size(Size::Sm)
            .start_icon(Icon::new(icons::TRASH_2))
            .on_click(move |_, _, cx| {
                router::open("/notes", cx);
                Workspace::delete_note(&id, cx);
            });
        Stack::new()
            .gap(Gap::Sm)
            .children(all)
            .child(Heading::new(note.name()).level(1).size(HeadingSize::Xl))
            .child(Text::new(changed).size(Size::Sm).tone(TextTone::Muted))
            .children(tags)
            .child(
                Inline::new()
                    .gap(Gap::Sm)
                    .child(mode)
                    .child(versions)
                    .child(delete),
            )
    }

    fn selected(&self, note: Option<&Note>, window: &Window, cx: &mut Context<Self>) -> AnyElement {
        let Some(note) = note else {
            return Container::new()
                .py_6()
                .child(EmptyState::new("Select a note"))
                .into_any_element();
        };
        let header = self.header(note, window, cx);
        match &self.editor {
            Some(editor) => reader::article(header, editor.clone(), &self.contents),
            None => reader(note, header, &self.contents, cx),
        }
    }

    /// The preview while a person writes, or the links of the note.
    fn side(&self, note: &Note, cx: &App) -> Panel {
        if self.editor.is_some() {
            return Panel::new("preview")
                .title("Preview")
                .child(rich_text("preview", &note.body, cx).heading_offset(1));
        }
        Panel::new("links")
            .title("Links")
            .child(note_links(note, cx))
    }
}

/// Adds an empty note and opens it.
pub fn create(cx: &mut App) {
    let id = Workspace::change(cx, |workspace, _| workspace.add_note());
    router::open(Route::note(&id), cx);
}

impl Render for Notes {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let id = self.note.as_ref();
        let note = id.and_then(|id| Workspace::get(cx).note(id)).cloned();
        let content = if is_phone(window) {
            // A phone shows the list or the note.
            match &note {
                Some(_) => self.selected(note.as_ref(), window, cx),
                None => self.list(cx).into_any_element(),
            }
        } else {
            let list = SplitterPane::new("list", self.list(cx))
                .label("Width of the list")
                .size(SplitterSize::Percent(24.))
                .min(264.)
                .max(SplitterSize::Percent(50.));
            let selected = self.selected(note.as_ref(), window, cx);
            let splitter = Splitter::new("notes")
                .pane(list)
                .pane(SplitterPane::new("note", selected).min(240.));
            match note.as_ref().filter(|_| is_wide(window)) {
                Some(note) => splitter.pane(
                    SplitterPane::new("side", self.side(note, cx))
                        .label("Width of the links")
                        .size(SplitterSize::Percent(24.))
                        .min(320.)
                        .max(SplitterSize::Percent(50.)),
                ),
                None => splitter,
            }
            .into_any_element()
        };
        let versions = note.map(|note| {
            self.versions
                .update(cx, |versions, _| versions.note = Some(note.id));
            self.versions.clone()
        });
        div()
            .size_full()
            .min_h(rems(0.))
            .child(content)
            .children(versions)
    }
}
