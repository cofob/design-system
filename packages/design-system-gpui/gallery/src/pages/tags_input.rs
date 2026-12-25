use cofob_design_system::{
    Button, ButtonVariant, Form, Gap, Inline, Stack, TagsInput, TagsInputLabels, TagsInputState,
    Text,
};
use gpui::{App, Div, Entity, ParentElement as _, Window};

use crate::example::{column, example, page};

fn tags<const N: usize>(
    id: &'static str,
    values: [&'static str; N],
    window: &mut Window,
    cx: &mut App,
) -> Entity<TagsInputState> {
    window.use_keyed_state(id, cx, |window, cx| {
        TagsInputState::new(window, cx).default_value(values)
    })
}

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let topics = tags("topics", ["Design", "Code"], window, cx);
    let skills = tags("skills", ["TypeScript"], window, cx);
    let people = window.use_keyed_state("people", cx, |window, cx| {
        TagsInputState::new(window, cx).validate(|value| {
            (!value.contains('@')).then(|| format!("{value} is not an email address.").into())
        })
    });
    let hashtags = window.use_keyed_state("hashtags", cx, |window, cx| {
        TagsInputState::new(window, cx)
            .max(3)
            .default_value(["travel", "food"])
    });
    let ingredients = tags("ingredients", ["Flour", "Water"], window, cx);
    let count = ingredients.read(cx).value().len();
    let keywords = tags("keywords", [], window, cx);
    let languages = tags("languages", ["English", "Estonian"], window, cx);
    let genres = window.use_keyed_state("genres", cx, |window, cx| {
        TagsInputState::new(window, cx)
            .max(3)
            .default_value(["Krimi"])
            .labels(TagsInputLabels {
                remove: |value| format!("{value} entfernen"),
                added: |value| format!("{value} hinzugefügt"),
                removed: |value| format!("{value} entfernt"),
                duplicate: |value| format!("{value} ist schon vorhanden"),
                max: |max| format!("Höchstens {max}."),
            })
    });

    let form = || column(0.);
    page(window, cx)
        .child(example(
            "Basic",
            form().child(
                TagsInput::new(&topics)
                    .label("Topics")
                    .placeholder("Add a topic"),
            ),
        ))
        .child(example(
            "In a form",
            form().child(
                Form::new("skills-form")
                    .on_submit(|_, _| {})
                    .child(
                        TagsInput::new(&skills)
                            .label("Skills")
                            .hint("Separate the skills with commas.")
                            .required(true),
                    )
                    .child(
                        Inline::new().child(Button::new("save", "Save")).child(
                            Button::new("reset", "Reset")
                                .variant(ButtonVariant::Secondary)
                                .on_click(move |_, _, cx| {
                                    skills.update(cx, |skills, cx| {
                                        skills.set_value(vec!["TypeScript".into()], cx);
                                    });
                                }),
                        ),
                    ),
            ),
        ))
        .child(example(
            "Validation",
            form().child(TagsInput::new(&people).label("Invite people")),
        ))
        .child(example(
            "Maximum",
            form().child(TagsInput::new(&hashtags).label("Hashtags").hint("Up to 3.")),
        ))
        .child(example(
            "Controlled",
            form().child(
                Stack::new()
                    .gap(Gap::Sm)
                    .child(TagsInput::new(&ingredients).label("Ingredients"))
                    .child(Text::new(format!("Ingredients: {count}"))),
            ),
        ))
        .child(example(
            "States",
            form().child(
                Stack::new()
                    .child(
                        TagsInput::new(&keywords)
                            .label("Keywords")
                            .error(Some("Add at least one keyword.")),
                    )
                    .child(TagsInput::new(&languages).label("Languages").disabled(true)),
            ),
        ))
        .child(example(
            "Translated",
            form().child(TagsInput::new(&genres).label("Genres")),
        ))
}
