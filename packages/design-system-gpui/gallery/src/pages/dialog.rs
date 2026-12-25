use cofob_design_system::{
    Align, Button, ButtonVariant, Dialog, Form, Gap, Inline, Size, Stack, Text, TextField,
    close_dialog,
};
use gpui::{App, Div, ParentElement as _, SharedString, Window};

use crate::example::{example, page, text};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let open = window.use_keyed_state("open", cx, |_, _| false);
    let project = window.use_keyed_state("project", cx, |_, _| SharedString::from("Field notes"));
    let name = text("name", "Field notes", window, cx);
    let version = || Text::new("Version 2.4, released on 14 July.");

    page(window, cx)
        .child(example(
            "Basic",
            Dialog::new("about", "About this site")
                .trigger("About this site")
                .child(version()),
        ))
        .child(example(
            "With a footer",
            Dialog::new("delete", "Delete this project?")
                .trigger("Delete project")
                .description("You cannot undo this action.")
                .footer(
                    Button::new("cancel", "Cancel")
                        .variant(ButtonVariant::Secondary)
                        .on_click(close_dialog),
                )
                .footer(
                    Button::new("delete", "Delete")
                        .variant(ButtonVariant::Danger)
                        .on_click(close_dialog),
                )
                .child(Text::new(
                    "All drafts and images in the project are removed.",
                )),
        ))
        .child(example("With a form", {
            let save = {
                let (open, project, name) = (open.clone(), project.clone(), name.clone());
                move |cx: &mut App| {
                    let name = name.read(cx).value(cx);
                    project.write(cx, name);
                    open.write(cx, false);
                }
            };
            let submit = save.clone();
            Stack::new()
                .gap(Gap::Sm)
                .align(Align::Center)
                .child(Text::new(format!("Name: {}", project.read(cx))))
                .child(
                    Dialog::new("rename", "Rename project")
                        .trigger("Rename")
                        .open(*open.read(cx))
                        .on_open_change(move |value, _, cx| open.write(cx, value))
                        .footer(Button::new("save", "Save").on_click(move |_, _, cx| save(cx)))
                        .child(
                            Form::new("rename-form")
                                .on_submit(move |_, cx| submit(cx))
                                .child(TextField::new(&name).label("Name").required(true)),
                        ),
                )
        }))
        .child(example(
            "Sizes",
            Inline::new()
                .gap(Gap::Sm)
                .child(
                    Dialog::new("small", "Small")
                        .size(Size::Sm)
                        .trigger("Small")
                        .child(version()),
                )
                .child(
                    Dialog::new("medium", "Medium")
                        .trigger("Medium")
                        .child(version()),
                )
                .child(
                    Dialog::new("large", "Large")
                        .size(Size::Lg)
                        .trigger("Large")
                        .child(version()),
                ),
        ))
        .child(example(
            "Long content, full screen in a narrow window",
            Dialog::new("releases", "Releases")
                .full_screen_on_mobile(true)
                .trigger("Releases")
                .footer(Button::new("done", "Done").on_click(close_dialog))
                .child(Stack::new().gap(Gap::Sm).children((1..=24).rev().map(
                    |release: usize| Text::new(format!("Version 2.{release}")).id(release),
                ))),
        ))
        .child(example(
            "Button labels",
            Dialog::new("comments", "Comments")
                .trigger(
                    Button::new("show-comments", "3")
                        .variant(ButtonVariant::Secondary)
                        .accessibility_label("Open 3 comments"),
                )
                .close_label("Close comments")
                .child(Text::new("Three comments are open.")),
        ))
}
