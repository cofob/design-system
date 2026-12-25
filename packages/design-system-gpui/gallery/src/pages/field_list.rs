use cofob_design_system::{
    Button, Checkbox, FieldList, FieldListLabels, FieldListRow, Form, Stack, Text, TextField, TextFieldState,
};
use gpui::{
    AnyView, App, AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render,
    SharedString, Window,
};

use crate::example::{page, wide_example};

/// Two fields of a row. The number stays the same when other rows change.
struct Row {
    id: usize,
    first: Entity<TextFieldState>,
    second: Entity<TextFieldState>,
}

impl Row {
    fn new(id: usize, first: &str, second: &str, window: &mut Window, cx: &mut App) -> Self {
        let mut field = |value: &str| {
            let value = SharedString::new(value);
            cx.new(|cx| TextFieldState::new(window, cx).default_value(value, window, cx))
        };
        Self {
            id,
            first: field(first),
            second: field(second),
        }
    }
}

struct FieldListPage {
    variables: Vec<Row>,
    secrets: Vec<usize>,
    links: Vec<Row>,
    guests: Vec<Row>,
    redirects: Vec<Row>,
    phones: Vec<Row>,
    next_id: usize,
    sent: SharedString,
}

pub fn open(window: &mut Window, cx: &mut App) -> AnyView {
    cx.new(|cx| FieldListPage {
        links: vec![
            Row::new(1, "Blog", "https://example.com", window, cx),
            Row::new(2, "Code", "https://example.org", window, cx),
        ],
        variables: vec![
            Row::new(1, "PORT", "8080", window, cx),
            Row::new(2, "API_TOKEN", "example", window, cx),
        ],
        secrets: vec![2],
        guests: vec![Row::new(1, "Mira", "mira@example.com", window, cx)],
        redirects: vec![
            Row::new(1, "/old", "/new", window, cx),
            Row::new(2, "news", "/blog", window, cx),
        ],
        phones: vec![Row::new(1, "+49 30 123456", "", window, cx)],
        next_id: 3,
        sent: "nothing".into(),
    })
    .into()
}

impl FieldListPage {
    /// Connects a list with its rows.
    fn list(
        &self,
        id: &'static str,
        rows: fn(&mut Self) -> &mut Vec<Row>,
        cx: &mut Context<Self>,
    ) -> FieldList {
        let add = cx.entity();
        let remove = cx.entity();
        FieldList::new(id)
            .on_add(move |window, cx| {
                add.update(cx, |page, cx| {
                    let row = Row::new(page.next_id, "", "", window, cx);
                    page.next_id += 1;
                    rows(page).push(row);
                    cx.notify();
                });
            })
            .on_remove(move |index, _, cx| {
                remove.update(cx, |page, cx| {
                    rows(page).remove(index);
                    cx.notify();
                });
            })
    }

    fn send(&mut self, cx: &mut Context<Self>) {
        let guests = self.guests.iter().map(|guest| {
            let (name, email) = (guest.first.read(cx), guest.second.read(cx));
            format!("{} <{}>", name.value(cx), email.value(cx))
        });
        self.sent = guests.collect::<Vec<_>>().join(", ").into();
        cx.notify();
    }
}

impl Render for FieldListPage {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let links = self
            .list("links", |page| &mut page.links, cx)
            .label("Links")
            .add_label("Add link")
            .rows(self.links.iter().enumerate().map(|(index, link)| {
                FieldListRow::new(("link", link.id), format!("Link {}", index + 1))
                    .child(TextField::new(&link.first).label("Name"))
                    .child(TextField::new(&link.second).label("Address"))
            }));
        let guests = self
            .list("guests", |page| &mut page.guests, cx)
            .label("Guests")
            .description("Up to 3.")
            .add_label("Add guest")
            .max(3)
            .rows(self.guests.iter().enumerate().map(|(index, guest)| {
                FieldListRow::new(("guest", guest.id), format!("Row {}", index + 1))
                    .child(TextField::new(&guest.first).label("Name"))
                    .child(TextField::new(&guest.second).label("Email"))
            }));
        let redirects = self
            .list("redirects", |page| &mut page.redirects, cx)
            .label("Redirects")
            .error(Some("Correct one redirect."))
            .rows(self.redirects.iter().enumerate().map(|(index, redirect)| {
                let from = redirect.first.read(cx).value(cx);
                let error = (!from.starts_with('/')).then_some("Start with a slash.");
                FieldListRow::new(("redirect", redirect.id), format!("Row {}", index + 1))
                    .child(TextField::new(&redirect.first).label("From").error(error))
                    .child(TextField::new(&redirect.second).label("To"))
            }));
        let phones = self
            .list("phones", |page| &mut page.phones, cx)
            .label("Telefonnummern")
            .add_label("Nummer hinzufügen")
            .labels(FieldListLabels {
                remove: |row| format!("{row} entfernen"),
                removed: |row| format!("{row} entfernt"),
            })
            .rows(self.phones.iter().enumerate().map(|(index, phone)| {
                FieldListRow::new(("phone", phone.id), format!("Nummer {}", index + 1))
                    .child(TextField::new(&phone.first).label("Telefon"))
            }));

        let names: Vec<_> = self
            .variables
            .iter()
            .map(|variable| variable.first.read(cx).value(cx))
            .collect();
        let secrets = cx.entity();
        let variables = self
            .list("variables", |page| &mut page.variables, cx)
            .accessibility_label("Variables")
            .columns([Some(2.), Some(3.), None])
            .add_label("Add variable")
            .rows(self.variables.iter().enumerate().map(|(index, variable)| {
                let id = variable.id;
                FieldListRow::new(("variable", id), format!("Variable {}", index + 1))
                    .child(TextField::new(&variable.first).label("Name"))
                    .child(TextField::new(&variable.second).label("Value"))
                    .child(
                        Checkbox::new(("secret", id), "Secret")
                            .checked(self.secrets.contains(&id))
                            .on_checked_change({
 let page = secrets.clone();
 move |checked, _, cx| page.update(cx, |page, cx| {
                                page.secrets.retain(|secret| *secret != id);
                                if checked {
                                    page.secrets.push(id);
                                }
                                cx.notify();
                            }) }),
                    )
            }));

        let submit = cx.entity();
        page(window, cx)
            .child(wide_example("Basic", links))
            .child(wide_example(
                "Column widths",
                Stack::new()
                    .child(variables)
                    .child(Text::new(format!("Names: {}", names.join(", ")))),
            ))
            .child(wide_example(
                "Limit and form",
                Stack::new()
                    .child(
                        Form::new("guest-form")
                            .on_submit(move |_, cx| submit.update(cx, Self::send))
                            .child(guests)
                            .child(
                                Button::new("send", "Send")
                                    .on_click(cx.listener(|page, _, _, cx| page.send(cx))),
                            ),
                    )
                    .child(Text::new(format!("Sent: {}", self.sent))),
            ))
            .child(wide_example("With errors", redirects))
            .child(wide_example("Translated", phones))
    }
}
