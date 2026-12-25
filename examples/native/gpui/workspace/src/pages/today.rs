use cofob_design_system::{
    Align, EmptyState, Gap, Grid, Heading, HeadingSize, List, ListItem, Stack, TextPart,
};
use gpui::{
    App, Context, IntoElement, ParentElement as _, Render, SharedString, Styled as _, Window, div,
};
use jiff::Timestamp;

use crate::{
    components::{Page, due_date, file_icon, link},
    router::{self, Route},
    store::Workspace,
    types::Id,
};

const LENGTH: usize = 5;

/// The first page: your tasks, and what changed.
pub struct Today;

impl Today {
    pub fn new(cx: &mut Context<Self>) -> Self {
        cx.observe(&Workspace::global(cx), |_, _, cx| cx.notify())
            .detach();
        Self
    }
}

fn section(title: &'static str, content: impl IntoElement) -> Stack {
    Stack::new()
        .gap(Gap::Sm)
        .child(Heading::new(title).level(2).size(HeadingSize::Sm))
        .child(content)
}

/// The person who changed an item, and how long ago that was.
pub fn author(id: &Id, author: &Id, time: Timestamp, cx: &App) -> TextPart {
    let workspace = Workspace::get(cx);
    let name = &workspace.person(author).name;
    let ago = workspace.format().ago(format!("ago {id}"), time);
    let label = SharedString::from(format!("{name},"));
    let row = div().flex().gap_1().child(label.clone()).child(ago);
    TextPart::element(label, row)
}

impl Render for Today {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let workspace = Workspace::get(cx);
        let format = workspace.format();
        let open = |route: Route| {
            move |_: &gpui::ClickEvent, _: &mut Window, cx: &mut App| {
                router::open(route.clone(), cx);
            }
        };
        let tasks = workspace.your_tasks().into_iter().map(|task| {
            let item = ListItem::new(task.id.clone(), task.name())
                .description(task.status.label())
                .on_click(open(Route::task(&task.id)));
            match due_date(task, &format) {
                Some(due) => item.trailing(due.id(format!("due {}", task.id))),
                None => item,
            }
        });
        let tasks: Vec<ListItem> = tasks.collect();
        let tasks = if tasks.is_empty() {
            EmptyState::new("No open tasks")
                .action(link("all", "All tasks", "/tasks"))
                .into_any_element()
        } else {
            List::new("tasks")
                .label("Your tasks")
                .items(tasks)
                .into_any_element()
        };
        let notes = workspace.latest_notes().into_iter().take(LENGTH);
        let notes = notes.map(|note| {
            ListItem::new(note.id.clone(), note.name())
                .description(author(&note.id, &note.author, note.updated_at, cx))
                .on_click(open(Route::note(&note.id)))
        });
        let files = workspace.latest_files().into_iter().take(LENGTH);
        let files = files.map(|file| {
            ListItem::new(file.id.clone(), file.name.clone())
                .icon(file_icon(file.kind))
                .description(author(&file.id, &file.author, file.at, cx))
                .on_click(open(Route::file(&file.id)))
        });
        let notes = List::new("notes").label("Last changed notes").items(notes);
        let files = List::new("files").label("New files").items(files);
        Page::new(format.today()).gap(Gap::Lg).child(
            Grid::new("today")
                .columns(3)
                .min_column_width(320.)
                .gap(Gap::Xl)
                .align(Align::Start)
                .child(section("Your tasks", tasks))
                .child(section("Last changed notes", notes))
                .child(section("New files", files)),
        )
    }
}
