//! Fields for numbers, dates, times, colors, and files.

use std::{cell::RefCell, path::PathBuf, rc::Rc};

use cofob_design_system::{
    ColorField, DateField, FileUpload, NumberField, Slider, TimeField, UploadFile, UploadState,
};
use gpui::{
    ExternalPaths, FileDropEvent, IntoElement as _, TestAppContext, VisualTestContext, point, px,
};
use gpui_kit::test::TestWindowExt as _;
use serde_json::Value;

use crate::common::{act, focused, labels, nodes, press, show};

type Log<T> = Rc<RefCell<Vec<T>>>;

fn type_text(cx: &mut VisualTestContext, text: &str) {
    act(cx, |window, cx| window.input(text, cx));
}

fn select_all(cx: &mut VisualTestContext) {
    press(cx, &["secondary-a"]);
}

fn text(cx: &mut VisualTestContext, role: &str) -> String {
    nodes(cx, role)[0]["value"]
        .as_str()
        .unwrap_or_default()
        .into()
}

#[gpui_kit::test]
fn slider_moves_with_the_keyboard(cx: &mut TestAppContext) {
    let (changes, commits): (Log<f64>, Log<f64>) = Default::default();
    let mut cx = show(cx, {
        let (changes, commits) = (changes.clone(), commits.clone());
        move |_, _| {
            let (changes, commits) = (changes.clone(), commits.clone());
            Slider::new("balance", "Balance")
                .min(-1.)
                .max(1.)
                .step(0.1)
                .on_value_change(move |value, _, _| changes.borrow_mut().push(value))
                .on_value_commit(move |value, _, _| commits.borrow_mut().push(value))
                .into_any_element()
        }
    });
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Balance");
    press(&mut cx, &["right", "right", "right", "left", "end", "home"]);
    assert_eq!(*changes.borrow(), [0.1, 0.2, 0.3, 0.2, 1., -1.]);
    assert_eq!(*commits.borrow(), *changes.borrow());

    let slider = &nodes(&mut cx, "Slider")[0];
    assert_eq!(slider["numeric_value"], -1.);
    assert_eq!(slider["min_numeric_value"], -1.);
    assert_eq!(slider["max_numeric_value"], 1.);
}

#[gpui_kit::test]
fn slider_shows_the_value_and_can_be_disabled(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        gpui::ParentElement::children(
            gpui::div(),
            [
                Slider::new("quality", "Quality")
                    .min(10.)
                    .default_value(5.)
                    .format_value(|value| format!("{value}%")),
                Slider::new("off", "Off").disabled(true),
            ],
        )
        .into_any_element()
    });
    assert_eq!(labels(&mut cx, "Slider"), ["Off", "Quality, 10%"]);
    press(&mut cx, &["tab", "right"]);
    assert_eq!(focused(&mut cx), "Quality, 11%");
    press(&mut cx, &["tab"]);
    assert_ne!(focused(&mut cx), "Off");
}

fn number(
    cx: &mut TestAppContext,
    field: impl Fn(NumberField) -> NumberField + 'static,
) -> (VisualTestContext, Log<Option<f64>>, Log<Option<f64>>) {
    let (changes, commits): (Log<Option<f64>>, Log<Option<f64>>) = Default::default();
    let cx = show(cx, {
        let (changes, commits) = (changes.clone(), commits.clone());
        move |_, _| {
            let (changes, commits) = (changes.clone(), commits.clone());
            field(NumberField::new("number").label("Number"))
                .on_value_change(move |value, _, _| changes.borrow_mut().push(value))
                .on_value_commit(move |value, _, _| commits.borrow_mut().push(value))
                .into_any_element()
        }
    });
    (cx, changes, commits)
}

#[gpui_kit::test]
fn number_field_steps_with_the_arrow_keys(cx: &mut TestAppContext) {
    let (mut cx, changes, commits) = number(cx, |field| {
        field.min(0.).max(20.).unit("mm").default_value(3.)
    });
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Number, mm");
    press(
        &mut cx,
        &["up", "down", "down", "shift-up", "shift-up", "up"],
    );
    assert_eq!(
        *changes.borrow(),
        [4., 3., 2., 12., 20.].map(Some),
        "Shift moves by ten steps, and the maximum stops the value"
    );
    assert_eq!(text(&mut cx, "SpinButton"), "20");
    press(&mut cx, &["enter"]);
    assert_eq!(*commits.borrow().last().unwrap(), Some(20.));
}

#[gpui_kit::test]
fn number_field_finishes_typed_text(cx: &mut TestAppContext) {
    let (mut cx, changes, commits) = number(cx, |field| field.min(10.).max(99.).default_value(20.));
    press(&mut cx, &["tab"]);
    select_all(&mut cx);
    type_text(&mut cx, "5");
    assert!(changes.borrow().is_empty(), "5 is below the minimum");
    type_text(&mut cx, "0");
    assert_eq!(*changes.borrow(), [Some(50.)]);
    assert!(commits.borrow().is_empty());
    press(&mut cx, &["enter"]);
    assert_eq!(*commits.borrow(), [Some(50.)]);

    select_all(&mut cx);
    type_text(&mut cx, "1000");
    press(&mut cx, &["enter"]);
    assert_eq!(text(&mut cx, "SpinButton"), "99");

    select_all(&mut cx);
    type_text(&mut cx, "many");
    press(&mut cx, &["enter"]);
    assert_eq!(text(&mut cx, "SpinButton"), "99", "the last number returns");

    select_all(&mut cx);
    press(&mut cx, &["backspace"]);
    assert_eq!(*changes.borrow().last().unwrap(), None);
}

#[gpui_kit::test]
fn number_field_calculates_and_escape_brings_the_number_back(cx: &mut TestAppContext) {
    let (mut cx, changes, _) = number(cx, |field| {
        field
            .calculate(true)
            .maximum_fraction_digits(2)
            .default_value(320.)
    });
    press(&mut cx, &["tab"]);
    select_all(&mut cx);
    type_text(&mut cx, "960/7");
    press(&mut cx, &["escape"]);
    assert_eq!(text(&mut cx, "SpinButton"), "320");
    select_all(&mut cx);
    type_text(&mut cx, "960/7");
    press(&mut cx, &["enter", "alt-up"]);
    assert_eq!(*changes.borrow(), [Some(137.14), Some(137.24)]);
}

#[gpui_kit::test]
fn number_field_buttons_and_label_change_the_number(cx: &mut TestAppContext) {
    let (mut cx, changes, commits) =
        number(cx, |field| field.min(0.).scrub(true).default_value(1.));
    assert_eq!(
        labels(&mut cx, "Button"),
        ["Decrease Number", "Increase Number"]
    );
    act(&mut cx, |window, cx| {
        window.click((gpui::ElementId::from("number"), "increment"), cx);
    });
    assert_eq!(*changes.borrow(), [Some(2.)]);
    assert_eq!(labels(&mut cx, "Status"), ["2"]);
    assert_eq!(focused(&mut cx), "Number");

    act(&mut cx, |window, cx| {
        let label = window
            .find((gpui::ElementId::from("number"), "label"))
            .bounds()
            .center();
        window.drag(label, label + point(px(40.), px(0.)), cx);
    });
    assert_eq!(
        *commits.borrow().last().unwrap(),
        *changes.borrow().last().unwrap()
    );
    assert!(changes.borrow().last().unwrap().unwrap() > 5.);
}

#[gpui_kit::test]
fn mixed_number_field_starts_at_its_value(cx: &mut TestAppContext) {
    let (mut cx, changes, _) = number(cx, |field| field.value(Some(12.)).mixed(true));
    assert_eq!(labels(&mut cx, "SpinButton"), ["Number, Different values"]);
    assert_eq!(text(&mut cx, "SpinButton"), "");
    press(&mut cx, &["tab", "up"]);
    assert_eq!(*changes.borrow(), [Some(13.)]);
}

#[gpui_kit::test]
fn date_field_accepts_text_and_a_day_of_the_calendar(cx: &mut TestAppContext) {
    let dates: Log<String> = Default::default();
    let mut cx = show(cx, {
        let dates = dates.clone();
        move |_, _| {
            let dates = dates.clone();
            DateField::new("date")
                .label("Date")
                .min("2026-08-03")
                .max("2026-08-28")
                .default_value("2026-08-10")
                .on_value_change(move |value, _, _| dates.borrow_mut().push(value.to_string()))
                .into_any_element()
        }
    });
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Date");
    select_all(&mut cx);
    type_text(&mut cx, "2026-8-5");
    press(&mut cx, &["enter"]);
    select_all(&mut cx);
    type_text(&mut cx, "20270101");
    press(&mut cx, &["enter"]);
    assert_eq!(*dates.borrow(), ["2026-08-05", "2026-08-28"]);

    // The calendar opens at the date of the field.
    press(&mut cx, &["alt-down"]);
    assert_eq!(labels(&mut cx, "Dialog"), ["Calendar"]);
    assert_eq!(focused(&mut cx), "2026-08-28");
    press(&mut cx, &["right"]);
    assert_eq!(focused(&mut cx), "2026-08-28", "the maximum stops the keys");
    press(&mut cx, &["up", "left", "enter"]);
    assert_eq!(*dates.borrow().last().unwrap(), "2026-08-20");
    assert!(nodes(&mut cx, "Dialog").is_empty());
    assert_eq!(focused(&mut cx), "Date");

    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Calendar, Date");
    press(&mut cx, &["space"]);
    assert_eq!(focused(&mut cx), "2026-08-20");
    press(&mut cx, &["left", "escape"]);
    assert!(nodes(&mut cx, "Dialog").is_empty());
    assert_eq!(dates.borrow().len(), 3);
}

#[gpui_kit::test]
fn calendar_has_a_day_for_the_keyboard_and_buttons(cx: &mut TestAppContext) {
    let dates: Log<String> = Default::default();
    let mut cx = show(cx, {
        let dates = dates.clone();
        move |_, _| {
            let dates = dates.clone();
            DateField::new("date")
                .label("Date")
                .default_value("2026-08-10")
                .on_value_change(move |value, _, _| dates.borrow_mut().push(value.to_string()))
                .into_any_element()
        }
    });
    let selected = |cx: &mut VisualTestContext| -> Vec<String> {
        nodes(cx, "Button")
            .iter()
            .filter(|node| node["selected"] == true)
            .map(|node| node["label"].as_str().unwrap().into())
            .collect()
    };
    press(&mut cx, &["tab", "alt-down", "right", "down"]);
    assert_eq!(focused(&mut cx), "2026-08-18");
    assert_eq!(selected(&mut cx), ["2026-08-10"]);
    press(&mut cx, &["pagedown"]);
    assert_eq!(focused(&mut cx), "2026-09-18");
    assert!(dates.borrow().is_empty());

    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Previous");
    press(&mut cx, &["enter"]);
    assert_eq!(focused(&mut cx), "Previous");
    assert_eq!(selected(&mut cx), ["2026-08-10"]);
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "August");
    press(&mut cx, &["pageup"]);
    assert_eq!(focused(&mut cx), "July");
    press(&mut cx, &["space", "tab", "tab"]);
    assert_eq!(focused(&mut cx), "January");
    press(&mut cx, &["space"]);
    // The focus goes from the month, which disappears, to the days.
    assert_eq!(focused(&mut cx), "2026-01-18");
    press(&mut cx, &["enter"]);
    assert_eq!(*dates.borrow(), ["2026-01-18"]);
    assert_eq!(focused(&mut cx), "Date");
}

#[gpui_kit::test]
fn time_field_accepts_text_and_steps(cx: &mut TestAppContext) {
    let times: Log<String> = Default::default();
    let mut cx = show(cx, {
        let times = times.clone();
        move |_, _| {
            let times = times.clone();
            TimeField::new("time")
                .label("Time")
                .min("09:00")
                .max("17:00")
                .step(900)
                .on_value_change(move |value, _, _| times.borrow_mut().push(value.to_string()))
                .into_any_element()
        }
    });
    press(&mut cx, &["tab", "up", "up"]);
    assert_eq!(focused(&mut cx), "Time");
    select_all(&mut cx);
    type_text(&mut cx, "1638");
    press(&mut cx, &["enter", "up", "up", "up"]);
    assert_eq!(*times.borrow(), ["09:00", "09:15", "16:45", "17:00"]);
    assert_eq!(text(&mut cx, "TimeInput"), "17:00");
}

#[gpui_kit::test]
fn color_field_accepts_text_and_the_picker(cx: &mut TestAppContext) {
    let (changes, commits): (Log<String>, Log<String>) = Default::default();
    let mut cx = show(cx, {
        let (changes, commits) = (changes.clone(), commits.clone());
        move |_, _| {
            let (changes, commits) = (changes.clone(), commits.clone());
            ColorField::new("color")
                .label("Color")
                .on_value_change(move |value, _, _| changes.borrow_mut().push(value.to_string()))
                .on_value_commit(move |value, _, _| commits.borrow_mut().push(value.to_string()))
                .into_any_element()
        }
    });
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Color picker, Color");
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Color");
    type_text(&mut cx, "F00");
    press(&mut cx, &["enter"]);
    assert_eq!(*changes.borrow(), ["#ff0000"]);
    assert_eq!(*commits.borrow(), ["#ff0000"]);

    press(&mut cx, &["shift-tab", "space"]);
    assert_eq!(labels(&mut cx, "Dialog"), ["Color picker"]);
    assert_eq!(focused(&mut cx), "Hue");
    press(&mut cx, &["pagedown", "pageup", "pageup"]);
    press(&mut cx, &["tab", "tab"]);
    assert_eq!(focused(&mut cx), "Lightness");
    press(&mut cx, &["end"]);
    assert_eq!(changes.borrow().last().unwrap(), "#ffffff");
    press(&mut cx, &["escape"]);
    assert!(nodes(&mut cx, "Dialog").is_empty());
    assert_eq!(focused(&mut cx), "Color picker, Color");
    assert_eq!(text(&mut cx, "TextInput"), "#ffffff");
}

fn file(name: &str, content: &str) -> PathBuf {
    let folder = std::env::temp_dir().join(format!("cofob-file-upload-{}", std::process::id()));
    std::fs::create_dir_all(&folder).unwrap();
    let path = folder.join(name);
    std::fs::write(&path, content).unwrap();
    path
}

#[gpui_kit::test]
fn file_upload_takes_files_of_the_dialog_and_dropped_files(cx: &mut TestAppContext) {
    let names: Log<Vec<String>> = Default::default();
    let mut cx = show(cx, {
        let names = names.clone();
        move |_, _| {
            let names = names.clone();
            FileUpload::new("photos", "Photos")
                .accept(["image/*"])
                .multiple(true)
                .max_files(2)
                .max_size(4)
                .required(true)
                .on_files_change(move |files, _, _| {
                    let files = files.iter().map(|file| file.name().to_string());
                    names.borrow_mut().push(files.collect());
                })
                .into_any_element()
        }
    });
    let name = "Photos, Choose files or drag them here, required";
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), name);
    press(&mut cx, &["space"]);
    assert!(cx.did_prompt_for_paths());
    let paths = vec![
        file("a.png", "a"),
        file("notes.txt", "a"),
        file("large.png", "large"),
    ];
    cx.simulate_path_prompt_response(|options| {
        assert!(options.multiple && options.files && !options.directories);
        Some(paths)
    });
    act(&mut cx, |_, _| {});
    assert_eq!(*names.borrow(), [["a.png"]]);
    assert_eq!(labels(&mut cx, "Alert"), ["2 files were not accepted."]);
    assert_eq!(labels(&mut cx, "ListItem"), ["a.png"]);

    let position = act(&mut cx, |window, _| window.find("photos").bounds().center());
    let paths = [file("b.png", "b"), file("c.png", "c")];
    cx.simulate_event(FileDropEvent::Entered {
        position,
        paths: ExternalPaths(paths.into_iter().collect()),
    });
    cx.simulate_event(FileDropEvent::Submit { position });
    act(&mut cx, |_, _| {});
    assert_eq!(*names.borrow().last().unwrap(), ["a.png", "b.png"]);
    assert_eq!(
        labels(&mut cx, "Alert"),
        ["Some files exceed the upload limit."]
    );

    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Remove a.png");
    press(&mut cx, &["space"]);
    assert_eq!(*names.borrow().last().unwrap(), ["b.png"]);
    assert_eq!(focused(&mut cx), name);
}

#[gpui_kit::test]
fn file_upload_shows_the_state_of_each_file(cx: &mut TestAppContext) {
    let retried: Log<String> = Default::default();
    let mut cx = show(cx, {
        let retried = retried.clone();
        move |_, _| {
            let retried = retried.clone();
            FileUpload::new("files", "Files")
                .default_files(vec![
                    UploadFile::new("a.mp3", 7),
                    UploadFile::new("b.mp4", 1_500_000),
                ])
                .file_state(|file| {
                    Some(match &*file.name() {
                        "a.mp3" => UploadState::Progress(60.),
                        _ => UploadState::Error("No connection.".into()),
                    })
                })
                .on_retry(move |file, _, _| retried.borrow_mut().push(file.name().to_string()))
                .into_any_element()
        }
    });
    let progress: Vec<Value> = nodes(&mut cx, "ProgressIndicator");
    assert_eq!(progress[0]["label"], "a.mp3");
    assert_eq!(progress[0]["numeric_value"], 60.);
    assert_eq!(labels(&mut cx, "Alert"), ["No connection."]);
    press(&mut cx, &["tab", "tab", "tab"]);
    assert_eq!(focused(&mut cx), "Retry b.mp4");
    press(&mut cx, &["enter"]);
    assert_eq!(*retried.borrow(), ["b.mp4"]);
}
