use cofob_design_system::{
    Button, ButtonVariant, Choice, Dialog, Form, RadioGroup, Select, TextField, TextFieldState,
};
use gpui::{
    App, Context, Entity, Focusable as _, IntoElement, ParentElement as _, Render, SharedString,
    Window,
};

use crate::{
    pages::{field_error, form_failure, text_field},
    router::{self, Router, set_query},
    server::ApiError,
    store::Store,
    types::{NewService, Region, ServiceType},
};

/// Opens with the address `/services?dialog=add`. Each time, the form starts empty.
pub struct AddServiceDialog {
    open: bool,
    name: Entity<TextFieldState>,
    repository: Entity<TextFieldState>,
    kind: SharedString,
    region: SharedString,
    pending: bool,
    error: Option<ApiError>,
}

fn is_open(cx: &App) -> bool {
    router::current(cx).get("dialog") == "add"
}

impl AddServiceDialog {
    pub fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        cx.observe_in(&Router::global(cx), window, |this, _, window, cx| {
            let open = is_open(cx);
            if open && !this.open {
                *this = Self::empty(window, cx);
            }
            this.open = open;
            cx.notify();
        })
        .detach();
        Self::empty(window, cx)
    }

    fn empty(window: &mut Window, cx: &mut Context<Self>) -> Self {
        Self {
            open: is_open(cx),
            name: text_field("", window, cx),
            repository: text_field("", window, cx),
            kind: ServiceType::Web.name().into(),
            region: Region::Helsinki.name().into(),
            pending: false,
            error: None,
        }
    }

    fn submit(&mut self, cx: &mut Context<Self>) {
        if self.pending {
            return;
        }
        let text = |field: &Entity<TextFieldState>| -> SharedString {
            field.read(cx).value(cx).trim().to_string().into()
        };
        let id = text(&self.name);
        let input = NewService {
            id: id.clone(),
            repository: text(&self.repository),
            kind: ServiceType::find(&self.kind).unwrap_or(ServiceType::Web),
            region: Region::find(&self.region).unwrap_or(Region::Helsinki),
        };
        self.pending = true;
        cx.notify();
        let created = Store::create_service(input, cx);
        cx.spawn(async move |this, cx| {
            let result = created.await;
            this.update(cx, |this, cx| {
                this.pending = false;
                this.error = result.err();
                if this.error.is_none() {
                    set_query(&[("dialog", "")], cx);
                    router::open(format!("/services/{id}"), cx);
                }
                cx.notify();
            })
            .ok();
        })
        .detach();
    }
}

impl Render for AddServiceDialog {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let error = self.error.as_ref();
        let (name, repository) = (field_error(error, "id"), field_error(error, "repository"));
        let errors = [(&self.name, &name), (&self.repository, &repository)];
        let errors: Vec<_> = errors
            .into_iter()
            .filter_map(|(field, error)| Some((field.focus_handle(cx), error.clone()?)))
            .collect();
        let this = cx.weak_entity();
        let form = Form::new("add-form")
            .errors(errors)
            .pending(self.pending)
            .on_submit(move |_, cx| {
                this.update(cx, |this, cx| this.submit(cx)).ok();
            })
            .children(form_failure("The service was not added", error))
            .child(
                TextField::new(&self.name)
                    .label("Name")
                    .hint("It is a part of the address and does not change.")
                    .error(name)
                    .required(true),
            )
            .child(
                TextField::new(&self.repository)
                    .label("Repository")
                    .placeholder("git.example.com/platform/shop")
                    .error(repository)
                    .required(true),
            )
            .child(
                RadioGroup::new("type", "Type")
                    .options([
                        Choice::new("web", "Web").description("Answers HTTP requests"),
                        Choice::new("worker", "Worker")
                            .description("Runs all the time without an address"),
                        Choice::new("cron", "Cron").description("Starts at given times and ends"),
                    ])
                    .value(self.kind.clone())
                    .on_value_change(cx.listener(|this, kind: &SharedString, _, cx| {
                        this.kind = kind.clone();
                        cx.notify();
                    })),
            )
            .child(
                Select::new("region")
                    .label("Region")
                    .options(
                        Region::ALL
                            .iter()
                            .map(|region| (region.name(), region.name())),
                    )
                    .value(self.region.clone())
                    .on_value_change(cx.listener(|this, region: &SharedString, _, cx| {
                        this.region = region.clone();
                        cx.notify();
                    })),
            );
        let close = |cx: &mut App| set_query(&[("dialog", "")], cx);
        let cancel = Button::new("cancel", "Cancel")
            .variant(ButtonVariant::Secondary)
            .on_click(move |_, _, cx| close(cx));
        let submit = Button::new("submit", "Add")
            .loading(self.pending)
            .on_click(cx.listener(|this, _, _, cx| this.submit(cx)));
        Dialog::new("add-service", "Add service")
            .open(self.open)
            .on_open_change(move |open, _, cx| {
                if !open {
                    close(cx);
                }
            })
            .footer(cancel)
            .footer(submit)
            .child(form)
    }
}
