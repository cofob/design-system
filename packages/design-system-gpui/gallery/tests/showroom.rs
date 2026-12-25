//! The documentation in the gallery. The tests need `docs.json`, see `tools/native-docs`.

use std::path::Path;

use cofob_design_system_gallery::{Gallery, Place};
use gpui::{Entity, IntoElement as _, TestAppContext, VisualTestContext, px, size};
use serde_json::Value;

#[allow(dead_code)]
#[path = "../../tests/components/common.rs"]
mod common;

use common::{act, focused, labels, nodes, press, settle, state};

fn docs() -> Value {
    let file = Path::new(env!("CARGO_MANIFEST_DIR")).join("docs.json");
    let text = std::fs::read_to_string(file).expect("run `npm run docs:native` and build again");
    serde_json::from_str(&text).unwrap()
}

/// Opens the gallery at a page.
fn open(cx: &mut TestAppContext, id: &str) -> (VisualTestContext, Entity<Gallery>) {
    let place = Place::find(id).expect("the page exists");
    state(
        cx,
        move |window, cx| {
            window.resize(size(px(1100.), px(800.)));
            Gallery::new(place, |_| (), window, cx)
        },
        |gallery| gallery.clone().into_any_element(),
    )
}

/// The names of the headings with this level.
fn headings(cx: &mut VisualTestContext, level: u64) -> Vec<String> {
    nodes(cx, "Heading")
        .iter()
        .filter(|node| node["level"] == level)
        .map(|node| node["label"].as_str().unwrap_or_default().to_string())
        .collect()
}

fn components(docs: &Value) -> impl Iterator<Item = &Value> {
    let groups = docs["groups"].as_array().unwrap().iter();
    groups.flat_map(|group| group["components"].as_array().unwrap())
}

#[gpui_kit::test]
fn every_component_has_a_page(cx: &mut TestAppContext) {
    let docs = docs();
    let (mut cx, gallery) = open(cx, "start");
    for component in components(&docs) {
        let name = component["name"].as_str().unwrap();
        println!("{name}");
        let place = Place::component(name).unwrap();
        act(&mut cx, |window, cx| {
            gallery.update(cx, |gallery, cx| gallery.open(place, window, cx));
        });
        assert_eq!(headings(&mut cx, 1).first().map(String::as_str), Some(name));
        let texts = labels(&mut cx, "Label").join("\n");
        let description = component["description"][0]["text"].as_str().unwrap();
        assert!(texts.contains(description), "{name}: no description");
        if component["states"][0]["state"] != "done" {
            assert!(
                texts.contains("Not available on gpui."),
                "{name}: no reason"
            );
            continue;
        }
        assert!(
            texts.contains(component["use"][0]["text"].as_str().unwrap()),
            "{name}: no use"
        );
        let titles = headings(&mut cx, 2);
        for title in ["Examples", "API"] {
            assert!(
                titles.iter().any(|other| other == title),
                "{name}: no {title}"
            );
        }
        // An example that is only for macOS is not on the page.
        let shown = headings(&mut cx, 3);
        let examples = component["examples"].as_array().unwrap().iter();
        let missing: Vec<_> = examples
            .map(|example| example["title"].as_str().unwrap())
            .filter(|title| *title != "On macOS" && !shown.iter().any(|shown| shown == title))
            .collect();
        assert!(
            cfg!(target_os = "macos") || missing.is_empty(),
            "{name}: no example {missing:?}"
        );
        let codes = labels(&mut cx, "Button")
            .iter()
            .filter(|label| *label == "Code")
            .count();
        assert!(codes > 0, "{name}: no code");
    }
}

#[gpui_kit::test]
fn the_search_finds_a_component_by_its_description(cx: &mut TestAppContext) {
    let (mut cx, _) = open(cx, "start");
    press(&mut cx, &["secondary-k"]);
    assert_eq!(labels(&mut cx, "Dialog"), ["Search"]);
    // "Multi-line text input."
    press(
        &mut cx,
        &["m", "u", "l", "t", "i", "-", "l", "i", "n", "e", "enter"],
    );
    assert_eq!(headings(&mut cx, 1), ["Textarea"]);
    assert!(nodes(&mut cx, "Dialog").is_empty());
}

#[gpui_kit::test]
fn the_keyboard_opens_a_page_and_the_code_of_an_example(cx: &mut TestAppContext) {
    let (mut cx, _) = open(cx, "start");
    let reach = |cx: &mut VisualTestContext, name: &str| {
        for _ in 0..200 {
            press(cx, &["tab"]);
            if focused(cx) == name {
                return;
            }
        }
        panic!("Tab does not reach {name}");
    };
    reach(&mut cx, "Kbd");
    press(&mut cx, &["enter"]);
    assert_eq!(headings(&mut cx, 1), ["Kbd"]);
    reach(&mut cx, "Code");
    press(&mut cx, &["enter"]);
    settle(&mut cx);
    let code = nodes(&mut cx, "Group");
    assert!(code.iter().any(|node| {
        node["value"]
            .as_str()
            .is_some_and(|text| text.contains("Kbd::new"))
    }));
}

/// Each control has a name, and no heading level is left out.
#[gpui_kit::test]
fn the_pages_are_accessible(cx: &mut TestAppContext) {
    let (mut cx, gallery) = open(cx, "start");
    // Without an example app, the page "examples" does not exist.
    for id in [
        "start",
        "installation",
        "rules",
        "foundations",
        "accessibility",
        "examples",
        "table",
    ] {
        let Some(place) = Place::find(id) else {
            assert_eq!(id, "examples");
            continue;
        };
        act(&mut cx, |window, cx| {
            gallery.update(cx, |gallery, cx| gallery.open(place, window, cx));
        });
        for role in [
            "Button",
            "Link",
            "Heading",
            "Table",
            "RadioGroup",
            "Navigation",
            "Image",
        ] {
            for name in labels(&mut cx, role) {
                assert!(!name.trim().is_empty(), "{id}: a {role} has no name");
            }
        }
        assert_eq!(headings(&mut cx, 1).len(), 1, "{id}");
        let levels = nodes(&mut cx, "Heading");
        let has = |level: u64| levels.iter().any(|node| node["level"] == level);
        assert!(
            !has(3) || has(2),
            "{id}: a level of the headings is missing"
        );
        assert_eq!(nodes(&mut cx, "Main").len(), 1, "{id}");
    }
}
