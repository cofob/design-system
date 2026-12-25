use cofob_design_system::{
    Board, BoardColumn, BoardItem, Gap, Inline, Justify, Size, Stack, Text, TextTone,
};
use gpui::{App, IntoElement, ParentElement as _, div};

use super::open;
use crate::{
    components::{due_date, people},
    store::Workspace,
    types::{Status, Task},
};

/// The area, the steps, the people, and the date of a task.
fn card(id: &str, cx: &App) -> impl IntoElement + use<> {
    let workspace = Workspace::get(cx);
    let Some(task) = workspace.task(id) else {
        return div().into_any_element();
    };
    let area = task.area.label();
    let text = match task.progress() {
        (_, 0) => area.into(),
        (done, count) => format!("{area}, {done} of {count} steps"),
    };
    let due = due_date(task, &workspace.format());
    let row = (!task.people.is_empty() || due.is_some()).then(|| {
        Inline::new()
            .justify(Justify::Between)
            .child(people(&task.people, workspace))
            .children(due)
    });
    Stack::new()
        .gap(Gap::Sm)
        .child(Text::new(text).size(Size::Sm).tone(TextTone::Muted))
        .children(row)
        .into_any_element()
}

pub fn board(tasks: &[Task]) -> Board {
    let columns = Status::ALL.iter().map(|status| {
        let tasks = tasks.iter().filter(|task| task.status == *status);
        let items = tasks.map(|task| {
            let id = task.id.clone();
            BoardItem::new(id.clone(), task.name()).on_click(move |_, _, cx| open(&id, cx))
        });
        BoardColumn::new(status.id(), status.label(), items)
    });
    Board::new("board", columns)
        .empty("No tasks")
        .item(|item, _, cx| card(&item.id, cx))
        .on_move(|change, _, cx| {
            if let Some(status) = Status::find(&change.column) {
                Workspace::change(cx, |workspace, _| {
                    workspace.move_task(&change.id, status, change.before.as_deref());
                });
            }
        })
}
