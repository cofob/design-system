use cofob_design_system::{Gap, Heading, HeadingSize, List, ListItem, Stack, Text, TextTone};
use gpui::{App, ParentElement as _};

use crate::{
    components::file_icon,
    references,
    router::{self, Route},
    store::Workspace,
    types::Note,
};

fn section(title: &'static str, items: Vec<ListItem>) -> Option<Stack> {
    let list = List::new(title).label(title);
    (!items.is_empty()).then(|| {
        Stack::new()
            .gap(Gap::Sm)
            .child(Heading::new(title).level(3).size(HeadingSize::Sm))
            .child(list.items(items))
    })
}

/// The notes with a link to this note, and the files that it uses.
pub fn note_links(note: &Note, cx: &App) -> Stack {
    let data = &Workspace::get(cx).data;
    let notes = data.notes.iter();
    let notes = notes.filter(|other| references::links_to_note(&other.body, &note.id));
    let notes = notes.map(|other| {
        let route = Route::note(&other.id);
        ListItem::new(other.id.clone(), other.name())
            .on_click(move |_, _, cx| router::open(route.clone(), cx))
    });
    let files = data.files.iter();
    let files = files.filter(|file| references::uses_file(&note.body, &file.id));
    let files = files.map(|file| {
        let route = Route::file(&file.id);
        ListItem::new(file.id.clone(), file.name.clone())
            .icon(file_icon(file.kind))
            .on_click(move |_, _, cx| router::open(route.clone(), cx))
    });
    let notes = section("Notes with a link to this note", notes.collect());
    let files = section("Files in this note", files.collect());
    let empty =
        (notes.is_none() && files.is_none()).then(|| Text::new("No links").tone(TextTone::Muted));
    Stack::new()
        .gap(Gap::Lg)
        .children(notes)
        .children(files)
        .children(empty)
}
