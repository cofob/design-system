use cofob_design_system::{
    Align, Button, ButtonVariant, Disclosure, Form, Stack, TextField,
};
use gpui::{App, Div, ParentElement as _, Styled as _, Window, div};

use crate::example::{column, example, page, text, wide_example};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let open = window.use_keyed_state("open", cx, |_, _| false);
    let is_open = *open.read(cx);
    let button = open.clone();
    let branch = text("branch", "main", window, cx);
    let command = text("command", "npm run build", window, cx);

    page(window, cx)
        .child(wide_example(
            "Basic",
            Disclosure::new("requirements", "System requirements")
                .child("Node.js 24 and 2 GB of memory."),
        ))
        .child(wide_example(
            "Open at first",
            Disclosure::new("changes", "Changes in this version")
                .default_open(true)
                .child("Faster search and fewer requests."),
        ))
        .child(wide_example(
            "Without animation",
            Disclosure::new("still", "System requirements")
                .animate(false)
                .child("Node.js 24 and 2 GB of memory."),
        ))
        .child(wide_example(
            "Controlled",
            Stack::new()
                .align(Align::Start)
                .child(
                    Button::new("log", if is_open { "Hide log" } else { "Show log" })
                        .variant(ButtonVariant::Secondary)
                        .on_click(move |_, _, cx| button.write(cx, !is_open)),
                )
                .child(
                    Disclosure::new("build-log", "Build log")
                        .open(is_open)
                        .on_open_change(move |value, _, cx| open.write(cx, value))
                        .child("Built 42 pages in 3 seconds."),
                ),
        ))
        .child(example(
            "In a form",
            column(0.).child(
                Form::new("deploy").on_submit(|_, _| {}).child(
                    Stack::new()
                        .child(TextField::new(&branch).label("Branch"))
                        .child(
                            Disclosure::new("advanced", "Advanced settings")
                                .child(TextField::new(&command).label("Build command")),
                        )
                        .child(
                            div()
                                .flex()
                                .flex_col()
                                .child(Button::new("deploy", "Deploy")),
                        ),
                ),
            ),
        ))
}
