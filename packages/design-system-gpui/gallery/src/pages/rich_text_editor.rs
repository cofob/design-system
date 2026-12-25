use cofob_design_system::{
    Button, ButtonVariant, CodeBlock, Gap, Inline, RichTextEditor, RichTextEditorLabels,
    RichTextFormat, RichTextToolbarItem, Size, Stack, Text, TextareaState,
};
use gpui::{App, Div, Entity, ParentElement as _, Window};

use crate::{
    example::{page, wide_example},
    icons,
};

const PLAN: &str = "## Release plan

- Write the **notes**
- Publish the *package* with `npm publish`

See the [guide](https://example.com/guide).";

const TERMS: &str = "Read the **terms** before you start.

1. Choose a plan.
2. Add your data.";

/// The text of an editor. It stays while the page is open.
fn text(
    id: &'static str,
    value: &'static str,
    window: &mut Window,
    cx: &mut App,
) -> Entity<TextareaState> {
    window.use_keyed_state(id, cx, |window, cx| {
        TextareaState::new(window, cx).default_value(value, window, cx)
    })
}

/// A text with at most this many characters.
fn limited(
    id: &'static str,
    max_length: usize,
    window: &mut Window,
    cx: &mut App,
) -> Entity<TextareaState> {
    window.use_keyed_state(id, cx, |window, cx| {
        TextareaState::new(window, cx).max_length(max_length, cx)
    })
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    use RichTextFormat::{Bold, BulletList, Code, Heading, Italic, Link, OrderedList};
    let short = || [Bold, Italic, Link];
    let note = text("note", "", window, cx);
    let plan = text("plan", PLAN, window, cx);
    let comment = limited("comment", 280, window, cx);
    let article = text("article", "", window, cx);
    let journal = text("journal", "", window, cx);
    let message = text("message", "", window, cx);
    let issue = text("issue", "", window, cx);
    let terms = text("terms", TERMS, window, cx);
    let locked = text("locked", "Locked by the **owner**.", window, cx);
    let sizes = [("Small", Size::Sm), ("Medium", Size::Md), ("Large", Size::Lg)]
        .map(|(label, size)| {
            RichTextEditor::new(&text(label, "Text", window, cx))
                .label(label)
                .size(size)
                .formats(short())
        });
    let log = text("log", "", window, cx);
    let contacts = text(
        "contacts",
        "[Chat](irc://irc.example.com/help)",
        window,
        cx,
    );
    let german = text("nachricht", "", window, cx);
    let labels = RichTextEditorLabels {
        toolbar: "Formatierung".into(),
        bold: "Fett".into(),
        italic: "Kursiv".into(),
        apply: "Anwenden".into(),
        remove: "Entfernen".into(),
        invalid_url: "Gib eine gültige URL ein.".into(),
        ..Default::default()
    };
    let markdown = plan.read(cx).value(cx);
    let insert_date = {
        let journal = journal.clone();
        RichTextToolbarItem::button("Insert date", icons::CALENDAR, move |window, cx| {
            journal.update(cx, |journal, cx| journal.insert("2026-12-23", window, cx));
        })
    };

    page(window, cx)
        .child(wide_example(
            "Basic",
            RichTextEditor::new(&note)
                .label("Note")
                .placeholder("Write a note"),
        ))
        .child(wide_example(
            "Markdown value",
            Stack::new()
                .child(RichTextEditor::new(&plan).label("Plan"))
                .child(
                    CodeBlock::new("value", markdown)
                        .language("markdown")
                        .copyable(false),
                ),
        ))
        .child(wide_example("In a form", form(window, cx)))
        .child(wide_example(
            "Limited formats",
            RichTextEditor::new(&comment)
                .label("Comment")
                .size(Size::Sm)
                .formats([Bold, Italic, Code, Link, BulletList]),
        ))
        .child(wide_example(
            "Toolbar items",
            RichTextEditor::new(&article)
                .label("Article")
                .heading_levels([2, 3])
                .toolbar([
                    vec![Heading.into()],
                    vec![Bold.into(), Italic.into(), Link.into()],
                    vec![BulletList.into(), OrderedList.into()],
                    vec![RichTextToolbarItem::Undo, RichTextToolbarItem::Redo],
                ]),
        ))
        .child(wide_example(
            "Custom toolbar button",
            RichTextEditor::new(&journal)
                .label("Journal")
                .toolbar([vec![Bold.into(), Italic.into()], vec![insert_date]]),
        ))
        .child(wide_example(
            "Without a toolbar",
            RichTextEditor::new(&message)
                .label("Message")
                .hint("Markdown and keyboard shortcuts work.")
                .toolbar([]),
        ))
        .child(wide_example("Commands", commands(&issue)))
        .child(wide_example(
            "Read-only",
            RichTextEditor::new(&terms).label("Terms").read_only(true),
        ))
        .child(wide_example(
            "Disabled",
            RichTextEditor::new(&locked).label("Summary").disabled(true),
        ))
        .child(wide_example("Sizes", Stack::new().children(sizes)))
        .child(wide_example(
            "Height",
            RichTextEditor::new(&log)
                .label("Change log")
                .rows(3)
                .max_rows(7),
        ))
        .child(wide_example(
            "Link protocols",
            RichTextEditor::new(&contacts)
                .label("Contacts")
                .link_protocols(["https", "irc"]),
        ))
        .child(wide_example(
            "Translated labels",
            RichTextEditor::new(&german)
                .label("Nachricht")
                .formats(short())
                .labels(labels),
        ))
}

/// A report that needs at least 20 characters.
fn form(window: &mut Window, cx: &mut App) -> Stack {
    let report = limited("report", 500, window, cx);
    let result = window.use_keyed_state("report-result", cx, |_, _| (None::<&str>, String::new()));
    let (error, status) = result.read(cx).clone();
    let send = {
        let (report, result) = (report.clone(), result.clone());
        move |_: &gpui::ClickEvent, _: &mut Window, cx: &mut App| {
            let count = report.read(cx).value(cx).chars().count();
            result.update(cx, |result, cx| {
                *result = if count < 20 {
                    (Some("The report is too short."), String::new())
                } else {
                    (None, format!("Sent {count} characters"))
                };
                cx.notify();
            });
        }
    };
    let reset = {
        let report = report.clone();
        move |_: &gpui::ClickEvent, window: &mut Window, cx: &mut App| {
            report.update(cx, |report, cx| report.set_value("", window, cx));
        }
    };
    Stack::new()
        .child(
            RichTextEditor::new(&report)
                .label("Report")
                .hint("Describe the problem in at least 20 characters.")
                .error(error)
                .required(true),
        )
        .child(
            Inline::new()
                .gap(Gap::Sm)
                .child(Button::new("send", "Send").on_click(send))
                .child(
                    Button::new("reset", "Reset")
                        .variant(ButtonVariant::Secondary)
                        .on_click(reset),
                ),
        )
        .children((!status.is_empty()).then(|| Text::new(status)))
}

/// Buttons outside of the editor that change its text.
fn commands(issue: &Entity<TextareaState>) -> Stack {
    let (template, clear) = (issue.clone(), issue.clone());
    Stack::new()
        .child(RichTextEditor::new(issue).label("Issue"))
        .child(
            Inline::new()
                .gap(Gap::Sm)
                .child(
                    Button::new("template", "Insert template")
                        .variant(ButtonVariant::Secondary)
                        .on_click(move |_, window, cx| {
                            let text = "## Steps\n\nOpen the page.\n\n## Result\n\nThe page is empty.";
                            template.update(cx, |issue, cx| issue.insert(text, window, cx));
                        }),
                )
                .child(
                    Button::new("clear", "Clear")
                        .variant(ButtonVariant::Secondary)
                        .on_click(move |_, window, cx| {
                            clear.update(cx, |issue, cx| {
                                issue.set_value("", window, cx);
                                issue.focus(window, cx);
                            });
                        }),
                ),
        )
}
