use cofob_design_system::{
    Button, ButtonVariant, Choice, Combobox, ComboboxState, Dialog, Form, RadioGroup, TagsInput,
    TagsInputChange, TagsInputState,
};
use gpui::{
    App, AppContext as _, Context, Entity, Focusable as _, IntoElement, ParentElement as _, Render,
    SharedString, Window,
};

use crate::{
    pages::{field_error, form_failure, is_email},
    router::{self, Router, set_query},
    server::ApiError,
    store::Store,
    types::{Invitation, Role},
};

/// Opens with the address `/members?dialog=invite`. Each time, the form starts empty.
pub struct InviteDialog {
    open: bool,
    emails: Entity<TagsInputState>,
    role: SharedString,
    services: Entity<ComboboxState>,
    pending: bool,
    error: Option<ApiError>,
}

fn is_open(cx: &App) -> bool {
    router::current(cx).get("dialog") == "invite"
}

impl InviteDialog {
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
        let emails = cx.new(|cx| {
            TagsInputState::new(window, cx).max(10).validate(|email| {
                (!is_email(email)).then(|| format!("{email} is not an email address.").into())
            })
        });
        cx.subscribe(&emails, |this, _, _: &TagsInputChange, cx| {
            this.error = None;
            cx.notify();
        })
        .detach();
        // The search runs on the server, so the list is up to date.
        let services = cx.new(|cx| {
            ComboboxState::new(window, cx)
                .multiple()
                .load_options(|text, cx| {
                    let text = text.to_lowercase();
                    Store::change(cx, |store, cx| {
                        store.request(cx, move |server, _| {
                            let mut services: Vec<_> = server.db.services.iter().collect();
                            services.sort_by(|a, b| a.id.cmp(&b.id));
                            let services = services
                                .into_iter()
                                .filter(|service| service.id.contains(&text));
                            let options = services.map(|service| {
                                Choice::new(service.id.clone(), service.id.clone())
                                    .description(service.settings.description.clone())
                            });
                            Ok::<_, ApiError>(options.collect())
                        })
                    })
                })
        });
        Self {
            open: is_open(cx),
            emails,
            role: Role::Developer.name().into(),
            services,
            pending: false,
            error: None,
        }
    }

    fn submit(&mut self, cx: &mut Context<Self>) {
        let emails = self.emails.read(cx).value().to_vec();
        if self.pending {
            return;
        }
        cx.notify();
        if emails.is_empty() {
            self.error = Some(ApiError {
                message: "The form is not complete.".into(),
                fields: [("emails", "Enter an email address.".into())].into(),
            });
            return;
        }
        self.pending = true;
        let invitation = Invitation {
            emails,
            role: Role::find(&self.role).unwrap_or(Role::Developer),
            service_ids: self.services.read(cx).value().to_vec(),
        };
        let invited = Store::invite_members(invitation, cx);
        cx.spawn(async move |this, cx| {
            let result = invited.await;
            this.update(cx, |this, cx| {
                this.pending = false;
                this.error = result.err();
                if this.error.is_none() {
                    set_query(&[("dialog", "")], cx);
                }
                cx.notify();
            })
            .ok();
        })
        .detach();
    }
}

impl Render for InviteDialog {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let error = field_error(self.error.as_ref(), "emails");
        let errors = error
            .clone()
            .map(|error| (self.emails.focus_handle(cx), error));
        let this = cx.weak_entity();
        let form = Form::new("invite-form")
            .errors(errors)
            .pending(self.pending)
            .on_submit(move |_, cx| {
                this.update(cx, |this, cx| this.submit(cx)).ok();
            })
            .children(form_failure(
                "The invitations were not sent",
                self.error.as_ref(),
            ))
            .child(
                TagsInput::new(&self.emails)
                    .label("Email addresses")
                    .hint("Press Enter after each address.")
                    .error(error),
            )
            .child(
                RadioGroup::new("role", "Role")
                    .options([
                        Choice::new("admin", "Admin").description("Everything without billing"),
                        Choice::new("developer", "Developer")
                            .description("Deploys, variables, and backups"),
                        Choice::new("viewer", "Viewer").description("Reads only"),
                    ])
                    .value(self.role.clone())
                    .on_value_change(cx.listener(|this, role: &SharedString, _, cx| {
                        this.role = role.clone();
                        cx.notify();
                    })),
            )
            .child(
                Combobox::new(&self.services)
                    .label("Services")
                    .hint("Without a selection, the members can open all services."),
            );
        let close = |cx: &mut App| set_query(&[("dialog", "")], cx);
        let cancel = Button::new("cancel", "Cancel")
            .variant(ButtonVariant::Secondary)
            .on_click(move |_, _, cx| close(cx));
        let send = Button::new("send", "Send")
            .loading(self.pending)
            .on_click(cx.listener(|this, _, _, cx| this.submit(cx)));
        Dialog::new("invite-members", "Invite members")
            .open(self.open)
            .on_open_change(move |open, _, cx| {
                if !open {
                    close(cx);
                }
            })
            .footer(cancel)
            .footer(send)
            .child(form)
    }
}
