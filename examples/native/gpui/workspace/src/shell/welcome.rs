use cofob_design_system::{
    Button, ButtonVariant, DescriptionItem, DescriptionList, Dialog, Form, Gap, SegmentedControl,
    Stack, Stepper, StepperItem, Text, TextField, TextFieldState, TextTone,
};
use gpui::{
    AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render, SharedString, Window,
};

use crate::{
    store::Workspace,
    types::{Presence, YOU},
};

const STEPS: [(&str, &str); 3] = [("name", "Name"), ("status", "Status"), ("team", "Team")];

/// The first dialog: the profile of the user.
pub struct Welcome {
    step: usize,
    name: Entity<TextFieldState>,
    role: Entity<TextFieldState>,
    presence: Presence,
    /// Shows an error if there is no name.
    checked: bool,
}

impl Welcome {
    pub fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        cx.observe(&Workspace::global(cx), |_, _, cx| cx.notify())
            .detach();
        let you = Workspace::get(cx).you().clone();
        let field = |text: SharedString, window: &mut Window, cx: &mut Context<Self>| {
            cx.new(|cx| TextFieldState::new(window, cx).default_value(text, window, cx))
        };
        Self {
            step: 0,
            name: field(you.name, window, cx),
            role: field(you.role, window, cx),
            presence: you.presence,
            checked: false,
        }
    }

    fn text(field: &Entity<TextFieldState>, cx: &gpui::App) -> SharedString {
        field.read(cx).value(cx).trim().to_string().into()
    }

    fn next(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        self.checked = true;
        if Self::text(&self.name, cx).is_empty() {
            self.step = 0;
            self.name.update(cx, |name, cx| name.focus(window, cx));
        } else if self.step + 1 < STEPS.len() {
            self.step += 1;
        } else {
            self.finish(cx);
        }
        cx.notify();
    }

    fn finish(&mut self, cx: &mut Context<Self>) {
        let (name, role) = (Self::text(&self.name, cx), Self::text(&self.role, cx));
        let presence = self.presence;
        self.step = 0;
        Workspace::change(cx, |workspace, _| {
            if !name.is_empty() {
                workspace.rename(name);
            }
            workspace.set_role(role);
            workspace.set_presence(presence);
            workspace.data.welcomed = true;
        });
    }

    fn fields(&self, cx: &mut Context<Self>) -> Stack {
        let error = self.checked && Self::text(&self.name, cx).is_empty();
        match self.step {
            0 => Stack::new()
                .child(
                    TextField::new(&self.name)
                        .label("Name")
                        .error(error.then_some("Write your name.")),
                )
                .child(TextField::new(&self.role).label("Role")),
            1 => {
                let status = SegmentedControl::new("status", "Status")
                    .options(Presence::options())
                    .value(self.presence.id())
                    .on_value_change(cx.listener(|this, id: &SharedString, _, cx| {
                        this.presence = Presence::find(id).unwrap_or(this.presence);
                        cx.notify();
                    }));
                let hint = "You can change it later in the menu at your picture.";
                Stack::new()
                    .child(status)
                    .child(Text::new(hint).tone(TextTone::Muted))
            }
            _ => {
                let people = Workspace::get(cx).data.people.iter();
                let people = people.filter(|person| person.id != YOU);
                let list = people.fold(DescriptionList::new("team"), |list, person| {
                    let (name, role) = (person.name.clone(), person.role.clone());
                    list.item(DescriptionItem::new(name, role))
                });
                Stack::new()
                    .child(Text::new("Your team and what each person does:"))
                    .child(list)
            }
        }
    }
}

impl Render for Welcome {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let this = cx.weak_entity();
        let close = {
            let this = this.clone();
            move |open: bool, _: &mut Window, cx: &mut gpui::App| {
                if !open {
                    this.update(cx, |this, cx| this.finish(cx)).ok();
                }
            }
        };
        let steps = STEPS.map(|(id, label)| StepperItem::new(id, label));
        let stepper = Stepper::new("steps", STEPS[self.step].0, steps).on_step_change(cx.listener(
            |this, id: &SharedString, _, cx| {
                this.step = STEPS
                    .iter()
                    .position(|(step, _)| *step == id.as_ref())
                    .unwrap_or(0);
                cx.notify();
            },
        ));
        let form = Form::new("welcome-form")
            .on_submit(move |window, cx| {
                this.update(cx, |this, cx| this.next(window, cx)).ok();
            })
            .child(
                Stack::new()
                    .gap(Gap::Lg)
                    .child(stepper)
                    .child(self.fields(cx)),
            );
        let last = self.step + 1 == STEPS.len();
        let next = Button::new("next", if last { "Start" } else { "Next" })
            .on_click(cx.listener(|this, _, window, cx| this.next(window, cx)));
        let dialog = Dialog::new("welcome", "Set up your profile")
            .description("Six people build a weather station. The data stays on this device.")
            .open(!Workspace::get(cx).data.welcomed)
            .on_open_change(close)
            .child(form);
        let dialog = if self.step > 0 {
            let back = Button::new("back", "Back")
                .variant(ButtonVariant::Secondary)
                .on_click(cx.listener(|this, _, _, cx| {
                    this.step -= 1;
                    cx.notify();
                }));
            dialog.footer(back)
        } else {
            dialog
        };
        dialog.footer(next)
    }
}
