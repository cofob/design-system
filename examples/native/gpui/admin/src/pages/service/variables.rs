use std::collections::BTreeMap;

use cofob_design_system::{
    ActionBar, Alert, Button, ButtonVariant, Checkbox, EmptyState, FieldList, FieldListRow, Form,
    PasswordInput, Stack, TextEvent, TextField, TextFieldState, Toast, Tone,
};
use gpui::{
    Context, Entity, FocusHandle, Focusable as _, IntoElement, ParentElement as _, Render,
    SharedString, Subscription, Window,
};

use crate::{
    components::{load_error, skeleton, small_text},
    pages::text_field,
    router::Router,
    store::Store,
    types::{Id, Variable},
};

pub struct Variables {
    service: Id,
    /// The variables on the server. Empty until they are loaded.
    saved: Option<Vec<Variable>>,
    /// The error of the first request.
    load_error: Option<SharedString>,
    rows: Vec<Row>,
    /// Messages by the identifier of the variable.
    errors: BTreeMap<Id, SharedString>,
    pending: bool,
    failure: Option<SharedString>,
    /// Makes the identifiers of new variables.
    added: usize,
}

struct Row {
    id: Id,
    key: Entity<TextFieldState>,
    value: Entity<TextFieldState>,
    secret: bool,
    _changes: [Subscription; 2],
}

fn validate(variables: &[Variable]) -> BTreeMap<Id, SharedString> {
    let valid = |key: &str| {
        let mut letters = key.chars();
        letters
            .next()
            .is_some_and(|first| first.is_ascii_uppercase())
            && letters.all(|c| c.is_ascii_uppercase() || c.is_ascii_digit() || c == '_')
    };
    let errors = variables.iter().filter_map(|variable| {
        let key = &variable.key;
        let error = if !valid(key) {
            "Use capital letters, digits, and underscores.".into()
        } else if variables.iter().filter(|other| other.key == *key).count() > 1 {
            format!("{key} exists two times.").into()
        } else {
            return None;
        };
        Some((variable.id.clone(), error))
    });
    errors.collect()
}

fn count_changes(saved: &[Variable], current: &[Variable]) -> usize {
    let known = |id: &Id, list: &[Variable]| list.iter().any(|variable| variable.id == *id);
    let removed = saved
        .iter()
        .filter(|variable| !known(&variable.id, current))
        .count();
    removed
        + current
            .iter()
            .filter(|variable| !saved.contains(variable))
            .count()
}

impl Variables {
    pub fn new(service: Id, window: &mut Window, cx: &mut Context<Self>) -> Self {
        let mut variables = Self {
            service,
            saved: None,
            load_error: None,
            rows: Vec::new(),
            errors: BTreeMap::new(),
            pending: false,
            failure: None,
            added: 0,
        };
        variables.load(window, cx);
        variables
    }

    fn load(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        self.pending = true;
        cx.notify();
        let service = self.service.clone();
        let request = Store::change(cx, |store, cx| {
            store.request(cx, move |server, _| Ok(server.variables(&service)))
        });
        cx.spawn_in(window, async move |this, cx| {
            let result = request.await;
            this.update_in(cx, |this, window, cx| {
                this.pending = false;
                match result {
                    Ok(variables) => {
                        this.saved = Some(variables);
                        this.reset(window, cx);
                    }
                    Err(error) => this.load_error = Some(error.message),
                }
                cx.notify();
            })
            .ok();
        })
        .detach();
    }

    fn row(variable: &Variable, window: &mut Window, cx: &mut Context<Self>) -> Row {
        let id = &variable.id;
        let fields =
            [&variable.key, &variable.value].map(|text| text_field(text.clone(), window, cx));
        let changes = fields.each_ref().map(|field| {
            let id = id.clone();
            cx.subscribe(field, move |this, _, event, cx| {
                if matches!(event, TextEvent::Change) {
                    this.errors.remove(&id);
                    this.follow_changes(cx);
                }
            })
        });
        let [key, value] = fields;
        Row {
            id: id.clone(),
            key,
            value,
            secret: variable.secret,
            _changes: changes,
        }
    }

    /// Shows the variables of the server.
    fn reset(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        let saved = self.saved.clone().unwrap_or_default();
        self.rows = saved
            .iter()
            .map(|variable| Self::row(variable, window, cx))
            .collect();
        self.errors.clear();
        self.follow_changes(cx);
    }

    fn current(&self, cx: &gpui::App) -> Vec<Variable> {
        let variables = self.rows.iter().map(|row| Variable {
            id: row.id.clone(),
            key: row.key.read(cx).value(cx),
            value: row.value.read(cx).value(cx),
            secret: row.secret,
        });
        variables.collect()
    }

    fn changes(&self, cx: &gpui::App) -> usize {
        count_changes(self.saved.as_deref().unwrap_or_default(), &self.current(cx))
    }

    /// Asks before the person leaves the page with changes.
    fn follow_changes(&self, cx: &mut Context<Self>) {
        Router::set_unsaved(self.changes(cx) > 0, cx);
        cx.notify();
    }

    fn submit(&mut self, cx: &mut Context<Self>) {
        let variables = self.current(cx);
        if self.pending || self.changes(cx) == 0 {
            return;
        }
        self.errors = validate(&variables);
        cx.notify();
        if !self.errors.is_empty() {
            return;
        }
        self.pending = true;
        self.failure = None;
        let service = self.service.clone();
        let request = Store::change(cx, |store, cx| {
            store.request(cx, move |server, _| {
                Ok(server.set_variables(service, variables))
            })
        });
        let service = self.service.clone();
        cx.spawn(async move |this, cx| {
            let result = request.await;
            this.update(cx, |this, cx| {
                this.pending = false;
                match result {
                    Ok(saved) => {
                        this.saved = Some(saved);
                        let deploy = move |_: &mut Window, cx: &mut gpui::App| {
                            Store::deploy(service.clone(), cx);
                        };
                        let toast = Toast::new("Variables saved")
                            .description("The next deployment uses them.")
                            .tone(Tone::Success)
                            .action("Deploy", deploy);
                        Store::toast(toast, cx);
                    }
                    Err(error) => this.failure = Some(error.message),
                }
                this.follow_changes(cx);
            })
            .ok();
        })
        .detach();
    }

    fn fields(&self, index: usize, cx: &Context<Self>) -> FieldListRow {
        let row = &self.rows[index];
        let key = row.key.read(cx).value(cx);
        let name = if key.is_empty() {
            format!("Variable {}", index + 1).into()
        } else {
            key
        };
        let fields = FieldListRow::new(row.id.clone(), name).child(
            TextField::new(&row.key)
                .label("Name")
                .error(self.errors.get(&row.id).cloned()),
        );
        let fields = if row.secret {
            let value = PasswordInput::new(&row.value).label("Value");
            fields.child(value.toggle_label("Show the value"))
        } else {
            fields.child(TextField::new(&row.value).label("Value"))
        };
        let this = cx.weak_entity();
        fields.child(
            Checkbox::new("secret", "Secret")
                .checked(row.secret)
                .on_checked_change(move |secret, _, cx| {
                    this.update(cx, |this, cx| {
                        this.rows[index].secret = secret;
                        this.follow_changes(cx);
                    })
                    .ok();
                }),
        )
    }

    fn list(&self, cx: &Context<Self>) -> FieldList {
        let (add, remove) = (cx.weak_entity(), cx.weak_entity());
        FieldList::new("variables")
            .accessibility_label("Variables")
            .add_label("Add variable")
            .columns([Some(2.), Some(3.), None])
            .rows((0..self.rows.len()).map(|index| self.fields(index, cx)))
            .on_add(move |window, cx| {
                add.update(cx, |this, cx| {
                    this.added += 1;
                    let variable = Variable {
                        id: format!("new-{}", this.added).into(),
                        key: "".into(),
                        value: "".into(),
                        secret: false,
                    };
                    let row = Self::row(&variable, window, cx);
                    this.rows.push(row);
                    this.follow_changes(cx);
                })
                .ok();
            })
            .on_remove(move |index, _, cx| {
                remove
                    .update(cx, |this, cx| {
                        this.rows.remove(index);
                        this.follow_changes(cx);
                    })
                    .ok();
            })
    }
}

impl Render for Variables {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        if self.saved.is_none() {
            let error = self.load_error.as_ref().map(|error| {
                let this = cx.weak_entity();
                load_error(
                    "The variables did not load",
                    error,
                    self.pending,
                    move |window, cx| {
                        this.update(cx, |this, cx| this.load(window, cx)).ok();
                    },
                )
            });
            let placeholder = error.is_none().then(skeleton);
            return Stack::new()
                .children(error)
                .children(placeholder)
                .into_any_element();
        }
        let changes = self.changes(cx);
        let errors: Vec<(FocusHandle, SharedString)> = self
            .rows
            .iter()
            .filter_map(|row| Some((row.key.focus_handle(cx), self.errors.get(&row.id)?.clone())))
            .collect();
        let failure = self.failure.clone().map(|failure| {
            let alert = Alert::new("failure").tone(Tone::Danger);
            alert.title("The variables were not saved").text(failure)
        });
        let count = match changes {
            0 => "No changes".to_string(),
            1 => "1 change".to_string(),
            changes => format!("{changes} changes"),
        };
        let discard = Button::new("discard", "Discard")
            .variant(ButtonVariant::Secondary)
            .disabled(changes == 0 || self.pending)
            .on_click(cx.listener(|this, _, window, cx| this.reset(window, cx)));
        let save = Button::new("save", "Save")
            .loading(self.pending)
            .disabled(changes == 0)
            .on_click(cx.listener(|this, _, _, cx| this.submit(cx)));
        let this = cx.weak_entity();
        Form::new("variables-form")
            .errors(errors)
            .pending(self.pending)
            .on_submit(move |_, cx| {
                this.update(cx, |this, cx| this.submit(cx)).ok();
            })
            .children(
                self.rows
                    .is_empty()
                    .then(|| EmptyState::new("No variables")),
            )
            .child(self.list(cx))
            .children(failure)
            .child(
                ActionBar::new()
                    .child(small_text(count))
                    .action(discard)
                    .action(save),
            )
            .into_any_element()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn variable(id: &str, key: &str) -> Variable {
        Variable {
            id: id.to_string().into(),
            key: key.to_string().into(),
            value: "1".into(),
            secret: false,
        }
    }

    #[test]
    fn names_are_unique_and_have_capital_letters() {
        let errors = validate(&[
            variable("a", "PORT"),
            variable("b", "port"),
            variable("c", "PORT"),
            variable("d", "LOG_LEVEL"),
        ]);
        assert_eq!(errors.into_keys().collect::<Vec<_>>(), ["a", "b", "c"]);
    }

    #[test]
    fn a_change_is_a_new_a_different_or_a_removed_variable() {
        let saved = [variable("a", "A"), variable("b", "B")];
        assert_eq!(count_changes(&saved, &saved), 0);
        let current = [variable("a", "OTHER"), variable("c", "C")];
        assert_eq!(count_changes(&saved, &current), 3);
    }
}
