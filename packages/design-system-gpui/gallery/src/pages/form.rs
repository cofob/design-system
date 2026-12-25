use std::{rc::Rc, time::Duration};

use cofob_design_system::{Button, Checkbox, Form, Select, TextField};
use gpui::{App, Div, Focusable as _, ParentElement as _, SharedString, Window};

use crate::example::{column, example, page, text};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let slug = text("slug", "field notes", window, cx);
    let slug_error = window.use_keyed_state("slug-error", cx, |_, _| None::<SharedString>);
    let create = Rc::new({
        let (slug, error) = (slug.clone(), slug_error.clone());
        move |_: &mut Window, cx: &mut App| {
            let spaces = slug.read(cx).value(cx).contains(' ');
            error.write(cx, spaces.then(|| "Remove the spaces.".into()));
        }
    });

    let email = text("email", "mira@example.com", window, cx);
    let email_error = window.use_keyed_state("email-error", cx, |_, _| None::<SharedString>);
    let pending = window.use_keyed_state("pending", cx, |_, _| false);
    let register = Rc::new({
        let (email, error, pending) = (email.clone(), email_error.clone(), pending.clone());
        move |window: &mut Window, cx: &mut App| {
            pending.write(cx, true);
            let known = email.read(cx).value(cx) == "mira@example.com";
            let (error, pending) = (error.clone(), pending.clone());
            window
                .spawn(cx, async move |cx| {
                    cx.background_executor()
                        .timer(Duration::from_millis(600))
                        .await;
                    cx.update(|_, cx| {
                        error.write(cx, known.then(|| "This address has an account.".into()));
                        pending.write(cx, false);
                    })
                })
                .detach();
        }
    });

    let nickname = text("nickname", "mira", window, cx);
    let nickname_error: SharedString = "Enter another nickname. This one is taken.".into();
    let plan_error: SharedString = "Select a plan.".into();
    let terms_error: SharedString = "Accept the terms.".into();
    let [plan, terms] = ["plan-focus", "terms-focus"].map(|id| {
        window
            .use_keyed_state(id, cx, |_, cx| cx.focus_handle())
            .read(cx)
            .clone()
    });

    let errors = |error: &Option<SharedString>, field: &gpui::FocusHandle| {
        error.clone().map(|error| (field.clone(), error))
    };
    let form = || column(0.);
    page(window, cx)
        .child(example(
            "Basic",
            form().child(
                Form::new("create")
                    .errors(errors(slug_error.read(cx), &slug.focus_handle(cx)))
                    .on_submit({
                        let create = create.clone();
                        move |window, cx| create(window, cx)
                    })
                    .child(
                        TextField::new(&slug)
                            .label("Project address")
                            .required(true)
                            .error(slug_error.read(cx).clone()),
                    )
                    .child(
                        Button::new("create-button", "Create")
                            .on_click(move |_, window, cx| create(window, cx)),
                    ),
            ),
        ))
        .child(example(
            "Errors from a server",
            form().child(
                Form::new("register")
                    .errors(errors(email_error.read(cx), &email.focus_handle(cx)))
                    .pending(*pending.read(cx))
                    .on_submit({
                        let register = register.clone();
                        move |window, cx| register(window, cx)
                    })
                    .child(
                        TextField::new(&email)
                            .label("Email")
                            .required(true)
                            .error(email_error.read(cx).clone()),
                    )
                    .child(
                        Button::new("register-button", "Create account")
                            .loading(*pending.read(cx))
                            .on_click(move |_, window, cx| register(window, cx)),
                    ),
            ),
        ))
        .child(example(
            "Error summary",
            form().child(
                Form::new("join")
                    .errors([
                        (nickname.focus_handle(cx), nickname_error.clone()),
                        (plan.clone(), plan_error.clone()),
                        (terms.clone(), terms_error.clone()),
                    ])
                    .summary("Correct these fields")
                    .child(
                        TextField::new(&nickname)
                            .label("Nickname")
                            .error(Some(nickname_error)),
                    )
                    .child(
                        Select::new("plan")
                            .label("Plan")
                            .placeholder("Select a plan")
                            .options([("free", "Free"), ("team", "Team")])
                            .error(Some(plan_error))
                            .focus_handle(&plan),
                    )
                    .child(
                        Checkbox::new("terms", "I accept the terms")
                            .error(Some(terms_error))
                            .focus_handle(&terms),
                    )
                    .child(Button::new("join-button", "Join")),
            ),
        ))
}
