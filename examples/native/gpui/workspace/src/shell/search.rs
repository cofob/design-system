use cofob_design_system::{CommandGroup, CommandItem, CommandPalette};
use gpui::{App, Context, SharedString, Task};

use super::Main;
use crate::{
    pages,
    references::{excerpt, matches, plain_text},
    router::{self, Route},
    store::Workspace,
};

const RESULTS: usize = 6;

fn page(id: impl Into<SharedString>, label: impl Into<SharedString>, route: Route) -> CommandItem {
    CommandItem::new(id, label).on_select(move |_, cx| router::open(route.clone(), cx))
}

/// Something that the search finds.
struct Found {
    label: SharedString,
    text: String,
    route: Route,
}

/// Finds tasks, notes, and files. A command shows the text around the first match.
fn search(query: &str, cx: &App) -> Vec<CommandGroup> {
    let data = &Workspace::get(cx).data;
    let tasks = data.tasks.iter().map(|task| Found {
        label: task.name(),
        text: task.description.to_string(),
        route: Route::task(&task.id),
    });
    let notes = data
        .notes
        .iter()
        .filter(|note| {
            let tags = note.tags.join(" ");
            matches(query, &[&note.title, &plain_text(&note.body), &tags])
        })
        .map(|note| Found {
            label: note.name(),
            text: plain_text(&note.body),
            route: Route::note(&note.id),
        });
    let files = data.files.iter().map(|file| Found {
        label: file.name.clone(),
        text: String::new(),
        route: Route::file(&file.id),
    });
    let group = |name: &'static str, found: Vec<Found>| {
        let commands = found.into_iter().take(RESULTS).enumerate();
        let commands = commands.map(|(index, found)| {
            page(format!("{name} {index}"), found.label, found.route)
                .description(excerpt(&found.text, query))
        });
        CommandGroup::new(name, commands)
    };
    let filter = |found: &Found| matches(query, &[&found.label, &found.text]);
    let groups = [
        ("Tasks", tasks.filter(filter).collect::<Vec<_>>()),
        ("Notes", notes.collect()),
        ("Files", files.filter(filter).collect()),
    ];
    groups
        .into_iter()
        .filter(|(_, found)| !found.is_empty())
        .map(|(name, found)| group(name, found))
        .collect()
}

impl Main {
    pub(super) fn search(&self, cx: &mut Context<Self>) -> CommandPalette {
        let pages = [
            ("Today", "/"),
            ("Tasks", "/tasks"),
            ("Notes", "/notes"),
            ("Files", "/files"),
            ("Settings", "/settings"),
        ]
        .map(|(label, address)| page(address, label, address.into()));
        let actions = [
            page("new-task", "New task", "/tasks?new=1".into()),
            CommandItem::new("new-note", "New note").on_select(|_, cx| pages::create_note(cx)),
            page("upload", "Upload files", "/files?upload=1".into()),
        ];
        let this = cx.weak_entity();
        CommandPalette::new("search-palette")
            .label("Search")
            .placeholder("Notes, files, tasks")
            .empty_label("Nothing found")
            .group(CommandGroup::new("Pages", pages))
            .group(CommandGroup::new("Actions", actions))
            .search(|query, cx| Task::ready(Ok::<_, ()>(search(&query, cx))))
            .open(self.search_open)
            .on_open_change(move |open, _, cx| {
                this.update(cx, |this, cx| {
                    this.search_open = open;
                    cx.notify();
                })
                .ok();
            })
    }
}
