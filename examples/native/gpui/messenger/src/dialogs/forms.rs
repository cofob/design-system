//! Dialogs with fields. An empty field gets an error after a press on the button.

use cofob_design_system::{
    Button, ButtonVariant, Checkbox, Choice, Combobox, ComboboxState, Form, Icon, IconButton,
    IconButtonSize, Size, TextField, TextFieldState,
};
use gpui::{
    App, AppContext as _, Context, Entity, FocusHandle, Focusable as _, IntoElement,
    ParentElement as _, Render, SharedString, Window, div, prelude::FluentBuilder as _,
};

use super::frame;
use crate::{
    data::people::contacts,
    icons,
    store::Messenger,
    types::{Answer, Content, Id, Place, Poll},
};

const EMPTY: &str = "Write a text.";
/// The longest text of a field in characters.
const LONGEST: usize = 60;

/// A text field that must have a text.
struct Field {
    state: Entity<TextFieldState>,
    checked: bool,
}

impl Field {
    fn new<T: 'static>(window: &mut Window, cx: &mut Context<T>) -> Self {
        let state = cx.new(|cx| TextFieldState::new(window, cx).max_length(LONGEST, cx));
        cx.observe(&state, |_, _, cx| cx.notify()).detach();
        Self {
            state,
            checked: false,
        }
    }

    fn text(&self, cx: &App) -> SharedString {
        self.state.read(cx).value(cx).trim().to_string().into()
    }

    /// The error, after the person tried to send the form.
    fn error(&self, cx: &App) -> Option<SharedString> {
        (self.checked && self.text(cx).is_empty()).then(|| EMPTY.into())
    }

    fn view(&self, label: impl Into<SharedString>, cx: &App) -> TextField {
        TextField::new(&self.state)
            .label(label)
            .required(true)
            .error(self.error(cx))
    }
}

/// Marks the fields as checked, and returns the texts if all of them have one.
fn check(fields: &mut [&mut Field], cx: &App) -> Option<Vec<SharedString>> {
    for field in &mut *fields {
        field.checked = true;
    }
    let texts: Vec<_> = fields.iter().map(|field| field.text(cx)).collect();
    texts.iter().all(|text| !text.is_empty()).then_some(texts)
}

fn errors(fields: &[&Field], cx: &App) -> Vec<(FocusHandle, SharedString)> {
    let fields = fields.iter();
    fields
        .filter_map(|field| Some((field.state.focus_handle(cx), field.error(cx)?)))
        .collect()
}

fn people<T: 'static>(
    without: &[Id],
    window: &mut Window,
    cx: &mut Context<T>,
) -> Entity<ComboboxState> {
    let people = contacts()
        .iter()
        .filter(|person| !without.iter().any(|id| id == person.id));
    let options = people.map(|person| Choice::new(person.id, person.name));
    let state = cx.new(|cx| ComboboxState::new(window, cx).options(options).multiple());
    cx.observe(&state, |_, _, cx| cx.notify()).detach();
    state
}

pub struct GroupDialog {
    name: Field,
    members: Entity<ComboboxState>,
}

impl GroupDialog {
    pub fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        Self {
            name: Field::new(window, cx),
            members: people(&[], window, cx),
        }
    }

    fn submit(&mut self, cx: &mut Context<Self>) {
        let name = check(&mut [&mut self.name], cx);
        let members = self.members.read(cx).value().to_vec();
        if let Some(name) = name.filter(|_| !members.is_empty()) {
            Messenger::change(cx, |messenger, cx| {
                messenger.close_dialog(cx);
                messenger.create_group(name[0].clone(), &members, cx);
            });
        }
        cx.notify();
    }
}

impl Render for GroupDialog {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let this = cx.entity();
        let no_members = self.name.checked && self.members.read(cx).value().is_empty();
        let form = Form::new("group")
            .errors(errors(&[&self.name], cx))
            .on_submit(move |_, cx| this.update(cx, Self::submit))
            .child(self.name.view("Name", cx))
            .child(
                Combobox::new(&self.members)
                    .label("Members")
                    .required(true)
                    .error(no_members.then_some("Select a person.")),
            );
        frame("New group", cx).child(form).footer(
            Button::new("create", "Create")
                .variant(ButtonVariant::Primary)
                .on_click(cx.listener(|this, _, _, cx| this.submit(cx))),
        )
    }
}

pub struct MembersDialog {
    chat: Id,
    members: Entity<ComboboxState>,
}

impl MembersDialog {
    pub fn new(chat: Id, window: &mut Window, cx: &mut Context<Self>) -> Self {
        let known = Messenger::get(cx).chat(&chat);
        let known = known.map_or(Vec::new(), |chat| {
            chat.members
                .iter()
                .map(|member| member.id.clone())
                .collect()
        });
        Self {
            chat,
            members: people(&known, window, cx),
        }
    }
}

impl Render for MembersDialog {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let members = self.members.read(cx).value().to_vec();
        let chat = self.chat.clone();
        let add = Button::new("add", "Add")
            .variant(ButtonVariant::Primary)
            .disabled(members.is_empty())
            .on_click(move |_, _, cx| {
                Messenger::change(cx, |messenger, cx| {
                    messenger.close_dialog(cx);
                    messenger.add_members(&chat, &members, cx);
                });
            });
        frame("Add members", cx)
            .child(Combobox::new(&self.members).label("Members"))
            .footer(add)
    }
}

pub struct PollDialog {
    chat: Id,
    question: Field,
    /// The number stays the same when another option goes away.
    options: Vec<(usize, Field)>,
    next: usize,
    multiple: bool,
}

/// The most options in a poll.
const OPTIONS: usize = 8;

impl PollDialog {
    pub fn new(chat: Id, window: &mut Window, cx: &mut Context<Self>) -> Self {
        Self {
            chat,
            question: Field::new(window, cx),
            options: vec![(0, Field::new(window, cx)), (1, Field::new(window, cx))],
            next: 2,
            multiple: false,
        }
    }

    fn submit(&mut self, cx: &mut Context<Self>) {
        let options = self.options.iter_mut().map(|(_, field)| field);
        let mut fields: Vec<&mut Field> = [&mut self.question].into_iter().chain(options).collect();
        if let Some(texts) = check(&mut fields, cx) {
            let options = texts[1..].iter().enumerate();
            let poll = Poll {
                question: texts[0].clone(),
                options: options
                    .map(|(index, label)| Answer {
                        id: format!("option-{index}").into(),
                        label: label.clone(),
                        votes: 0,
                    })
                    .collect(),
                multiple: self.multiple,
                closed: false,
                vote: Vec::new(),
            };
            let content = Content {
                poll: Some(poll),
                ..Content::default()
            };
            Messenger::change(cx, |messenger, cx| {
                messenger.close_dialog(cx);
                messenger.send(&self.chat, content, cx);
            });
        }
        cx.notify();
    }
}

impl Render for PollDialog {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let this = cx.entity();
        let options = self.options.iter().map(|(_, field)| field);
        let fields: Vec<&Field> = [&self.question].into_iter().chain(options).collect();
        let removable = self.options.len() > 2;
        let options: Vec<_> = self
            .options
            .iter()
            .enumerate()
            .map(|(index, (key, field))| {
                let (key, number) = (*key, index + 1);
                field
                    .view(format!("Option {number}"), cx)
                    .when(removable, |field| {
                        field.trailing(
                            IconButton::new(("remove", key), format!("Remove option {number}"))
                                .icon(Icon::new(icons::X))
                                .size(IconButtonSize::Sm)
                                .variant(ButtonVariant::Ghost)
                                .on_click(cx.listener(move |this, _, _, cx| {
                                    this.options.retain(|(known, _)| *known != key);
                                    cx.notify();
                                })),
                        )
                    })
            })
            .collect();
        let add = Button::new("add-option", "Add option")
            .size(Size::Sm)
            .variant(ButtonVariant::Secondary)
            .on_click(cx.listener(|this, _, window, cx| {
                let field = Field::new(window, cx);
                this.options.push((this.next, field));
                this.next += 1;
                cx.notify();
            }));
        let checked_form = this.clone();
        let form = Form::new("poll")
            .errors(errors(&fields, cx))
            .on_submit(move |_, cx| this.update(cx, Self::submit))
            .child(self.question.view("Question", cx))
            .children(options)
            .when(self.options.len() < OPTIONS, |form| {
                form.child(div().child(add))
            })
            .child(
                Checkbox::new("multiple", "Several answers")
                    .checked(self.multiple)
                    .on_checked_change(move |checked, _, cx| {
                        checked_form.update(cx, |this, cx| {
                            this.multiple = checked;
                            cx.notify();
                        });
                    }),
            );
        frame("New poll", cx).child(form).footer(
            Button::new("send", "Send")
                .variant(ButtonVariant::Primary)
                .on_click(cx.listener(|this, _, _, cx| this.submit(cx))),
        )
    }
}

pub struct PlaceDialog {
    chat: Id,
    name: Field,
    address: Field,
}

impl PlaceDialog {
    pub fn new(chat: Id, window: &mut Window, cx: &mut Context<Self>) -> Self {
        Self {
            chat,
            name: Field::new(window, cx),
            address: Field::new(window, cx),
        }
    }

    fn submit(&mut self, cx: &mut Context<Self>) {
        if let Some(texts) = check(&mut [&mut self.name, &mut self.address], cx) {
            let content = Content {
                place: Some(Place {
                    name: texts[0].clone(),
                    address: texts[1].clone(),
                }),
                ..Content::default()
            };
            Messenger::change(cx, |messenger, cx| {
                messenger.close_dialog(cx);
                messenger.send(&self.chat, content, cx);
            });
        }
        cx.notify();
    }
}

impl Render for PlaceDialog {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let this = cx.entity();
        let form = Form::new("place")
            .errors(errors(&[&self.name, &self.address], cx))
            .on_submit(move |_, cx| this.update(cx, Self::submit))
            .child(self.name.view("Name", cx))
            .child(self.address.view("Address", cx));
        frame("Send a place", cx).child(form).footer(
            Button::new("send", "Send")
                .variant(ButtonVariant::Primary)
                .on_click(cx.listener(|this, _, _, cx| this.submit(cx))),
        )
    }
}
