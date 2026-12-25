use gpui::App;

use super::Workspace;
use crate::types::{Id, Status, Task, YOU};

impl Workspace {
    pub fn task(&self, id: &str) -> Option<&Task> {
        self.data.tasks.iter().find(|task| task.id == id)
    }

    /// The open tasks of the user. Tasks without a date come last.
    pub fn your_tasks(&self) -> Vec<&Task> {
        let tasks = self.data.tasks.iter();
        let mut tasks: Vec<&Task> = tasks
            .filter(|task| task.status != Status::Done && task.has(YOU))
            .collect();
        tasks.sort_by_key(|task| (task.due.is_empty(), task.due.clone()));
        tasks
    }

    /// Adds the task with a new ID.
    pub fn add_task(&mut self, task: Task) -> Id {
        let id = self.create_id();
        let task = Task {
            id: id.clone(),
            ..task
        };
        self.data.tasks.insert(0, task);
        id
    }

    pub fn update_task(&mut self, id: &str, change: impl FnOnce(&mut Task)) {
        if let Some(task) = self.data.tasks.iter_mut().find(|task| task.id == id) {
            change(task);
        }
    }

    pub fn add_step(&mut self, task: &str, text: String) {
        let step = crate::types::Step {
            id: self.create_id(),
            text: text.into(),
            done: false,
        };
        self.update_task(task, |task| task.steps.push(step));
    }

    /// Moves the task before another task, or to the end of the column.
    pub fn move_task(&mut self, id: &str, status: Status, before: Option<&str>) {
        let tasks = &mut self.data.tasks;
        let index = tasks.iter().position(|task| task.id == id);
        let Some(index) = index.filter(|_| before != Some(id)) else {
            return;
        };
        let mut task = tasks.remove(index);
        task.status = status;
        let place = tasks
            .iter()
            .position(|task| Some(task.id.as_ref()) == before);
        tasks.insert(place.unwrap_or(tasks.len()), task);
    }

    pub fn delete_task(id: &str, cx: &mut App) {
        Self::change(cx, |workspace, cx| {
            let tasks = &mut workspace.data.tasks;
            let Some(index) = tasks.iter().position(|task| task.id == id) else {
                return;
            };
            let task = tasks.remove(index);
            workspace.show_deleted(
                "Task deleted",
                move |workspace| {
                    let index = index.min(workspace.data.tasks.len());
                    workspace.data.tasks.insert(index, task);
                },
                cx,
            );
        });
    }
}
