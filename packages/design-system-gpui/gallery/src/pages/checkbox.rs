use cofob_design_system::{Align, Button, Checkbox, Gap, Inline, Link, Size, Stack};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{column, example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let confirmed = window.use_keyed_state("confirmed", cx, |_, _| false);
    let saved = *confirmed.read(cx);
    let inbox = window.use_keyed_state("inbox", cx, |_, _| true);
    let projects = window.use_keyed_state("projects", cx, |_, _| false);
    let (in_inbox, in_projects) = (*inbox.read(cx), *projects.read(cx));

    page(window, cx)
        .child(example(
            "Basic",
            Checkbox::new("archived", "Include archived notes"),
        ))
        .child(example(
            "Description and default value",
            Checkbox::new("drafts", "Include drafts")
                .description("Show notes that are not published.")
                .default_checked(true),
        ))
        .child(example(
            "With an error",
            column(0.).child(
                Checkbox::new("privacy", "I accept the privacy policy")
                    .error(Some("Accept the policy to continue.")),
            ),
        ))
        .child(example(
            "Link in the label",
            Checkbox::new("terms", "I accept the ")
                .child(Link::new("terms-link", "terms of use").href("https://design.cofob.dev"))
                .required(true),
        ))
        .child(example(
            "Sizes",
            Inline::new()
                .gap(Gap::Lg)
                .child(Checkbox::new("small", "Small").size(Size::Sm))
                .child(Checkbox::new("medium", "Medium").size(Size::Md))
                .child(Checkbox::new("large", "Large").size(Size::Lg)),
        ))
        .child(example(
            "Controlled",
            column(0.).child(
                Stack::new()
                    .align(Align::Start)
                    .child(
                        Checkbox::new("codes", "I saved the recovery codes")
                            .checked(saved)
                            .on_checked_change(move |checked, _, cx| confirmed.write(cx, checked)),
                    )
                    .child(Button::new("continue", "Continue").disabled(!saved)),
            ),
        ))
        .child(example(
            "Select all",
            Stack::new()
                .gap(Gap::Sm)
                .child(
                    Checkbox::new("all", "All folders")
                        .checked(in_inbox && in_projects)
                        .indeterminate(in_inbox != in_projects)
                        .on_checked_change({
                            let (inbox, projects) = (inbox.clone(), projects.clone());
                            move |checked, _, cx| {
                                inbox.write(cx, checked);
                                projects.write(cx, checked);
                            }
                        }),
                )
                .child(
                    Checkbox::new("inbox-folder", "Inbox")
                        .checked(in_inbox)
                        .on_checked_change(move |checked, _, cx| inbox.write(cx, checked)),
                )
                .child(
                    Checkbox::new("projects-folder", "Projects")
                        .checked(in_projects)
                        .on_checked_change(move |checked, _, cx| projects.write(cx, checked)),
                ),
        ))
}
