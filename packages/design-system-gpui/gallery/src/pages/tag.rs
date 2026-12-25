use cofob_design_system::{Form, Gap, Inline, Size, Stack, Tag, TextField, Tone};
use gpui::{App, Div, Entity, ParentElement as _, SharedString, Window};

use crate::example::{column, example, page, text};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let tones = Inline::new()
        .gap(Gap::Sm)
        .child(Tag::new("design", "design"))
        .child(Tag::new("typography", "typography").tone(Tone::Accent))
        .child(Tag::new("documentation", "documentation").tone(Tone::Info))
        .child(Tag::new("stable", "stable").tone(Tone::Success))
        .child(Tag::new("deprecated", "deprecated").tone(Tone::Warning))
        .child(Tag::new("security", "security").tone(Tone::Danger));
    let sizes = Inline::new()
        .gap(Gap::Sm)
        .child(Tag::new("small", "Small").size(Size::Sm))
        .child(Tag::new("medium", "Medium"))
        .child(Tag::new("large", "Large").size(Size::Lg));

    let topics = window.use_keyed_state("topics", cx, |_, _| {
        ["layout", "color", "motion"].map(SharedString::from).to_vec()
    });
    let tags = window.use_keyed_state("tags", cx, |_, _| vec![SharedString::from("release")]);
    let tag = text("tag", "", window, cx);
    let input = Stack::new()
        .gap(Gap::Sm)
        .child(
            TextField::new(&tag)
                .label("Add a tag")
                .hint("Press Enter to add it."),
        )
        .child(removable(&tags, Tone::Accent, cx));
    let input = Form::new("add")
        .on_submit(move |window, cx| {
            let text = SharedString::from(tag.read(cx).value(cx).trim().to_string());
            if !text.is_empty() && !tags.read(cx).contains(&text) {
                tags.update(cx, |tags, cx| {
                    tags.push(text);
                    cx.notify();
                });
            }
            tag.update(cx, |tag, cx| tag.set_value("", window, cx));
        })
        .child(input);

    page(window, cx)
        .child(example("Basic", Tag::new("basic", "design")))
        .child(example("Tones", tones))
        .child(example("Sizes", sizes))
        .child(example("Removable", removable(&topics, Tone::Neutral, cx)))
        .child(example("With an input", column(0.).child(input)))
}

fn removable(tags: &Entity<Vec<SharedString>>, tone: Tone, cx: &App) -> Inline {
    let items = tags.read(cx).iter().map(|tag| {
        let (tags, removed) = (tags.clone(), tag.clone());
        Tag::new(tag.clone(), tag.clone())
            .tone(tone)
            .remove_label(format!("Remove {tag}"))
            .on_remove(move |_, cx| {
                tags.update(cx, |tags, cx| {
                    tags.retain(|tag| *tag != removed);
                    cx.notify();
                });
            })
    });
    Inline::new().gap(Gap::Sm).children(items)
}
