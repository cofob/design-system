use cofob_design_system::{
    Combobox, ComboboxEvent, ComboboxState, DateField, Gap, Grid, Select, Stack, TextEvent,
    TextField, TextFieldState, Textarea, TextareaState,
};
use gpui::{
    AppContext as _, Context, Entity, EventEmitter, IntoElement, ParentElement as _, Render,
    SharedString, Window,
};

use crate::{
    pages::{text_area, text_field},
    store::Workspace,
    types::{Area, Status, Task},
};

/// The person changed a field.
pub struct FieldsChange;

/// The fields of a task, for its details and for a new task.
pub struct TaskFields {
    pub title: Entity<TextFieldState>,
    description: Entity<TextareaState>,
    people: Entity<ComboboxState>,
    status: Status,
    area: Area,
    due: SharedString,
    /// Shows an error if there is no title.
    pub checked: bool,
}

impl EventEmitter<FieldsChange> for TaskFields {}

impl TaskFields {
    pub fn new(task: &Task, window: &mut Window, cx: &mut Context<Self>) -> Self {
        let title = text_field(task.title.clone(), window, cx);
        cx.subscribe(&title, Self::text_changed).detach();
        let description = text_area(task.description.clone(), window, cx);
        cx.subscribe(&description, Self::text_changed).detach();
        let people = Workspace::get(cx).data.people.iter();
        let options: Vec<_> = people
            .map(|person| (person.id.clone(), person.name.clone()))
            .collect();
        let people = cx.new(|cx| {
            ComboboxState::new(window, cx)
                .options(options)
                .multiple()
                .default_value(task.people.iter().cloned(), window, cx)
        });
        cx.subscribe(&people, |_, _, event, cx| {
            if matches!(event, ComboboxEvent::Value) {
                cx.emit(FieldsChange);
            }
        })
        .detach();
        Self {
            title,
            description,
            people,
            status: task.status,
            area: task.area,
            due: task.due.clone(),
            checked: false,
        }
    }

    fn text_changed<T: 'static>(
        &mut self,
        _: Entity<T>,
        event: &TextEvent,
        cx: &mut Context<Self>,
    ) {
        if matches!(event, TextEvent::Change) {
            cx.emit(FieldsChange);
            cx.notify();
        }
    }

    /// Writes the fields into a task.
    pub fn apply(&self, task: &mut Task, cx: &gpui::App) {
        task.title = self.title.read(cx).value(cx);
        task.description = self.description.read(cx).value(cx);
        task.people = self.people.read(cx).value().to_vec();
        task.status = self.status;
        task.area = self.area;
        task.due = self.due.clone();
    }

    /// Follows a change of the status from outside, such as a move on the board.
    pub fn set_status(&mut self, status: Status, cx: &mut Context<Self>) {
        if self.status != status {
            self.status = status;
            cx.notify();
        }
    }

    pub fn has_title(&self, cx: &gpui::App) -> bool {
        !self.title.read(cx).value(cx).trim().is_empty()
    }
}

impl Render for TaskFields {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let error = (self.checked && !self.has_title(cx)).then_some("Write a title.");
        let status = Select::new("status")
            .label("Status")
            .options(Status::options())
            .value(self.status.id())
            .on_value_change(cx.listener(|this, id: &SharedString, _, cx| {
                this.status = Status::find(id).unwrap_or(this.status);
                cx.emit(FieldsChange);
                cx.notify();
            }));
        let area = Select::new("area")
            .label("Area")
            .options(Area::options())
            .value(self.area.id())
            .on_value_change(cx.listener(|this, id: &SharedString, _, cx| {
                this.area = Area::find(id).unwrap_or(this.area);
                cx.emit(FieldsChange);
                cx.notify();
            }));
        let due = DateField::new("due")
            .label("Due date")
            .value(self.due.clone())
            .on_value_change(cx.listener(|this, date: &SharedString, _, cx| {
                this.due = date.clone();
                cx.emit(FieldsChange);
                cx.notify();
            }));
        Stack::new()
            .child(TextField::new(&self.title).label("Title").error(error))
            .child(
                Textarea::new(&self.description)
                    .label("Description")
                    .rows(3)
                    .autosize(true)
                    .max_rows(10),
            )
            .child(
                Grid::new("columns")
                    .columns(2)
                    .min_column_width(144.)
                    .gap(Gap::Md)
                    .child(status)
                    .child(area),
            )
            .child(Combobox::new(&self.people).label("People"))
            .child(due)
    }
}
