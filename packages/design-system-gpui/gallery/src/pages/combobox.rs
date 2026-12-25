use std::time::Duration;

use cofob_design_system::{
    Button, Choice, Combobox, ComboboxLabels, ComboboxState, Form, Gap, Stack, Text,
};
use gpui::{App, Context, Div, Entity, ParentElement as _, Window};

use crate::example::{column, example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let mut state = |id: &'static str, build: Build| -> Entity<ComboboxState> {
        window.use_keyed_state(id, cx, |window, cx| {
            build(ComboboxState::new(window, cx), window, cx)
        })
    };
    let framework = state("framework", |state, _, _| {
        state.options([("astro", "Astro"), ("react", "React"), ("svelte", "Svelte")])
    });
    let channels = state("channels", |state, window, cx| {
        state
            .options([
                ("email", "Email"),
                ("push", "Push"),
                ("slack", "Slack"),
                ("sms", "SMS"),
            ])
            .multiple()
            .default_value(["email", "push"], window, cx)
    });
    let office = state("office", |state, _, _| {
        state.options([
            Choice::new("tallinn", "Tallinn").group("Europe"),
            Choice::new("berlin", "Berlin").group("Europe"),
            Choice::new("tokyo", "Tokyo").group("Asia"),
            Choice::new("seoul", "Seoul").group("Asia"),
        ])
    });
    let city = state("city", |state, _, _| {
        state.load_options(|text, cx| {
            cx.spawn(async move |cx| {
                cx.background_executor()
                    .timer(Duration::from_millis(500))
                    .await;
                let text = text.to_lowercase();
                let cities = ["Tallinn", "Tampere", "Tartu", "Turku"];
                Ok::<_, ()>(
                    cities
                        .into_iter()
                        .filter(|city| city.to_lowercase().contains(&text))
                        .map(|city| Choice::new(city, city))
                        .collect(),
                )
            })
        })
    });
    let person = state("person", |state, _, _| {
        state
            .load_options(|_, cx| {
                cx.spawn(async move |cx| {
                    cx.background_executor()
                        .timer(Duration::from_millis(500))
                        .await;
                    Err("Offline")
                })
            })
            .labels(ComboboxLabels {
                loading: "Searching",
                load_error: "Search is offline. Try again later.",
                ..Default::default()
            })
    });
    let country = state("country", |state, _, _| {
        state.options([("ee", "Estonia"), ("fi", "Finland"), ("lv", "Latvia")])
    });
    let license = state("license", |state, window, cx| {
        state
            .options([
                Choice::new("mit", "MIT").description("Short and permissive"),
                Choice::new("apache", "Apache 2.0").description("Permissive with a patent grant"),
                Choice::new("gpl", "GPL 3.0")
                    .description("Not available for this project")
                    .disabled(true),
            ])
            .default_value(["mit"], window, cx)
    });
    let size = state("size", |state, window, cx| {
        state
            .options([("s", "Small"), ("m", "Medium"), ("l", "Large")])
            .default_value(["m"], window, cx)
    });
    let language = state("language", |state, window, cx| {
        state
            .options([("en", "English"), ("et", "Estonian"), ("fi", "Finnish")])
            .default_value(["en"], window, cx)
    });
    let reviewers = state("reviewers", |state, window, cx| {
        state
            .options([("ada", "Ada"), ("grace", "Grace"), ("linus", "Linus")])
            .multiple()
            .default_value(["ada"], window, cx)
    });
    let font = state("font", |state, window, cx| {
        state
            .options([("inter", "Inter"), ("manrope", "Manrope")])
            .default_text("man", window, cx)
    });
    let tag = state("tag", |state, window, cx| {
        state
            .options([("design", "Design"), ("typography", "Typography")])
            .default_text("ty", window, cx)
            .max_length(20)
    });
    let colors = state("colors", |state, window, cx| {
        state
            .options([("rot", "Rot"), ("blau", "Blau"), ("gelb", "Gelb")])
            .multiple()
            .default_value(["rot"], window, cx)
            .labels(ComboboxLabels {
                clear: "Löschen",
                no_results: "Keine Treffer",
                results: |count| format!("{count} Treffer"),
                remove: |label| format!("{label} entfernen"),
                added: |label| format!("{label} hinzugefügt"),
                removed: |label| format!("{label} entfernt"),
                ..Default::default()
            })
    });
    let region = state("region", |state, window, cx| {
        state
            .options([("eu", "Europe"), ("us", "North America")])
            .default_value(["eu"], window, cx)
    });
    let code = language.read(cx).value().join("");
    let selected = reviewers.read(cx).value().len();
    let text = font.read(cx).text(cx);
    let form = || column(0.);

    page(window, cx)
        .child(example(
            "Basic",
            form().child(
                Combobox::new(&framework)
                    .label("Framework")
                    .placeholder("Search frameworks"),
            ),
        ))
        .child(example(
            "Several values",
            form().child(Combobox::new(&channels).label("Channels")),
        ))
        .child(example(
            "Groups",
            form().child(Combobox::new(&office).label("Office")),
        ))
        .child(example(
            "Server search",
            form().child(
                Combobox::new(&city)
                    .label("City")
                    .placeholder("Type the name of a city"),
            ),
        ))
        .child(example(
            "Failed search",
            form().child(Combobox::new(&person).label("Person")),
        ))
        .child(example(
            "In a form",
            form().child(
                Form::new("invoice")
                    .child(
                        Combobox::new(&country)
                            .label("Country")
                            .hint("Used for the invoice.")
                            .required(true),
                    )
                    .child(Button::new("continue", "Continue")),
            ),
        ))
        .child(example(
            "Descriptions",
            form().child(Combobox::new(&license).label("License")),
        ))
        .child(example(
            "Clear button",
            form().child(Combobox::new(&size).label("Size").clearable(true)),
        ))
        .child(example(
            "Read the value",
            form().child(
                Stack::new()
                    .gap(Gap::Sm)
                    .child(Combobox::new(&language).label("Language"))
                    .child(Text::new(format!("Code: {code}"))),
            ),
        ))
        .child(example(
            "Read several values",
            form().child(
                Stack::new()
                    .gap(Gap::Sm)
                    .child(Combobox::new(&reviewers).label("Reviewers"))
                    .child(Text::new(format!("Selected: {selected}"))),
            ),
        ))
        .child(example(
            "Read the text",
            form().child(
                Stack::new()
                    .gap(Gap::Sm)
                    .child(Combobox::new(&font).label("Font"))
                    .child(Text::new(format!("Text: {text}"))),
            ),
        ))
        .child(example(
            "Text with a limit",
            form().child(Combobox::new(&tag).label("Tag")),
        ))
        .child(example(
            "Translated",
            form().child(Combobox::new(&colors).label("Farben").clearable(true)),
        ))
        .child(example(
            "Disabled",
            form().child(Combobox::new(&region).label("Region").disabled(true)),
        ))
}

type Build = fn(ComboboxState, &mut Window, &mut Context<ComboboxState>) -> ComboboxState;
