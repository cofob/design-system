mod board;
mod details;
mod fields;
mod new;

use cofob_design_system::{
    Button, ButtonVariant, EmptyState, Gap, Icon, Inline, List, ListItem, Progress,
    SegmentedControl, Select, TextPart, ToggleGroup,
};
use gpui::{
    AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render, SharedString,
    Styled as _, Window, div, rems,
};

use self::{board::board, details::TaskDetails, new::NewTask};
use crate::{
    components::{MasterDetail, Page, due_date, people},
    icons,
    router::{self, Router},
    store::Workspace,
    types::{Area, Status, Task},
};

pub struct Tasks {
    areas: Vec<SharedString>,
    list: bool,
    details: Option<Entity<TaskDetails>>,
    new: Entity<NewTask>,
}

impl Tasks {
    pub fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        cx.observe_in(&Router::global(cx), window, |this, _, window, cx| {
            this.follow(window, cx);
        })
        .detach();
        cx.observe_in(&Workspace::global(cx), window, |this, _, window, cx| {
            this.follow(window, cx);
        })
        .detach();
        let mut page = Self {
            areas: Vec::new(),
            list: false,
            details: None,
            new: cx.new(|cx| NewTask::new(window, cx)),
        };
        page.follow(window, cx);
        page
    }

    /// Shows the task of the address.
    fn follow(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        let id = router::current(cx).get("task");
        let task = Workspace::get(cx).task(&id).cloned();
        let shown = self.details.as_ref().map(|view| view.read(cx).id.clone());
        if shown != task.as_ref().map(|task| task.id.clone()) {
            self.details = task.map(|task| cx.new(|cx| TaskDetails::new(&task, window, cx)));
        }
        cx.notify();
    }

    fn filters(&self, person: &SharedString, cx: &mut Context<Self>) -> Inline {
        let areas = ToggleGroup::new("areas", "Areas")
            .multiple(true)
            .items(Area::options())
            .value(self.areas.iter().cloned())
            .on_value_change(cx.listener(|this, areas: &[SharedString], _, cx| {
                this.areas = areas.to_vec();
                cx.notify();
            }));
        let people = Workspace::get(cx).data.people.iter();
        let people = people.map(|person| (person.id.clone(), person.name.clone()));
        let everyone = (SharedString::from("all"), SharedString::from("All people"));
        let person = Select::new("person")
            .accessibility_label("Person")
            .options([everyone].into_iter().chain(people))
            .value(if person.is_empty() {
                "all".into()
            } else {
                person.clone()
            })
            .on_value_change(|person, _, cx| {
                let person = if person == "all" { "" } else { person.as_ref() };
                router::open(router::current(cx).with("person", person), cx);
            });
        let layout = SegmentedControl::new("layout", "Layout")
            .label_hidden(true)
            .options([("board", "Board"), ("list", "List")])
            .value(if self.list { "list" } else { "board" })
            .on_value_change(cx.listener(|this, layout: &SharedString, _, cx| {
                this.list = layout == "list";
                cx.notify();
            }));
        Inline::new()
            .gap(Gap::Sm)
            .child(areas)
            .child(div().w(rems(12.)).child(person))
            .child(layout)
    }
}

/// Opens a task. The selected person stays in the address.
fn open(id: &str, cx: &mut gpui::App) {
    router::open(router::current(cx).with("task", id), cx);
}

fn list(tasks: &[Task], cx: &gpui::App) -> List {
    let workspace = Workspace::get(cx);
    let format = workspace.format();
    let sorted = Status::ALL
        .iter()
        .flat_map(|status| tasks.iter().filter(move |task| task.status == *status));
    let items = sorted.map(|task| {
        let id = task.id.clone();
        let names = task
            .people
            .iter()
            .map(|id| workspace.person(id).name.as_ref());
        let names = names.collect::<Vec<_>>().join(", ");
        let trailing = Inline::new()
            .gap(Gap::Sm)
            .children(due_date(task, &format))
            .child(people(&task.people, workspace));
        ListItem::new(id.clone(), task.name())
            .description(format!("{}, {}", task.status.label(), task.area.label()))
            .trailing(TextPart::element(names, trailing))
            .on_click(move |_, _, cx| open(&id, cx))
    });
    List::new("tasks").label("Tasks").items(items)
}

impl Render for Tasks {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let person = router::current(cx).get("person");
        let tasks = Workspace::get(cx).data.tasks.iter();
        let tasks: Vec<Task> = tasks
            .filter(|task| {
                (self.areas.is_empty() || self.areas.iter().any(|area| area == task.area.id()))
                    && (person.is_empty() || task.has(&person))
            })
            .cloned()
            .collect();
        let done = tasks.iter().filter(|task| task.status == Status::Done);
        let done = done.count();
        let new = Button::new("new", "New task")
            .start_icon(Icon::new(icons::PLUS))
            .on_click(|_, _, cx| router::open(router::current(cx).with("new", "1"), cx));
        let page = Page::new("Tasks")
            .action(new)
            .child(self.filters(&person, cx));
        let page = if tasks.is_empty() {
            let all = Button::new("all", "Show all tasks")
                .variant(ButtonVariant::Secondary)
                .on_click(cx.listener(|this, _, _, cx| {
                    this.areas.clear();
                    router::open("/tasks", cx);
                    cx.notify();
                }));
            page.child(EmptyState::new("No tasks found").action(all))
        } else {
            let progress = Progress::new("done", "Done")
                .value(done as f64)
                .max(tasks.len() as f64)
                .value_label(format!("{done} of {}", tasks.len()))
                .show_label(true)
                .show_value(true);
            page.child(progress).child(if self.list {
                list(&tasks, cx).into_any_element()
            } else {
                board(&tasks).into_any_element()
            })
        };
        div()
            .size_full()
            .child(
                MasterDetail::new(page, "Select a task")
                    .details(self.details.clone())
                    .rows(self.list),
            )
            .child(self.new.clone())
    }
}
