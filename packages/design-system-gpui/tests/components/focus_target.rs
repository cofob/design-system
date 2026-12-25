//! The focus that an application gives to a control.

use std::{cell::Cell, rc::Rc};

use cofob_design_system::{
    Button, Checkbox, CheckboxGroup, Choice, ColorField, DateField, FileUpload, NumberField, Radio,
    RadioGroup, Select, Slider, Switch, TimeField,
};
use gpui::{FocusHandle, IntoElement as _, ParentElement as _, TestAppContext};

use crate::common::{act, focused, press, settle, show};

#[gpui_kit::test]
fn controls_take_the_focus_of_the_application(cx: &mut TestAppContext) {
    type Control = fn(&FocusHandle) -> gpui::AnyElement;
    let controls: [(&str, Control); 12] = [
        ("Checkbox", |focus| {
            Checkbox::new("a", "Checkbox")
                .focus_handle(focus)
                .into_any_element()
        }),
        ("Second box", |focus| {
            CheckboxGroup::new("b", "Group")
                .options([
                    Choice::new("1", "First box").disabled(true),
                    Choice::new("2", "Second box"),
                ])
                .focus_handle(focus)
                .into_any_element()
        }),
        ("Radio", |focus| {
            Radio::new("c", "Radio")
                .focus_handle(focus)
                .into_any_element()
        }),
        ("Second radio", |focus| {
            RadioGroup::new("d", "Group")
                .options([("1", "First radio"), ("2", "Second radio")])
                .default_value("2")
                .focus_handle(focus)
                .into_any_element()
        }),
        ("Switch", |focus| {
            Switch::new("e", "Switch")
                .focus_handle(focus)
                .into_any_element()
        }),
        ("Select", |focus| {
            Select::new("f")
                .label("Select")
                .options([("1", "One")])
                .focus_handle(focus)
                .into_any_element()
        }),
        ("Slider", |focus| {
            Slider::new("g", "Slider")
                .focus_handle(focus)
                .into_any_element()
        }),
        ("Number", |focus| {
            NumberField::new("h")
                .label("Number")
                .focus_handle(focus)
                .into_any_element()
        }),
        ("Date", |focus| {
            DateField::new("i")
                .label("Date")
                .focus_handle(focus)
                .into_any_element()
        }),
        ("Time", |focus| {
            TimeField::new("j")
                .label("Time")
                .focus_handle(focus)
                .into_any_element()
        }),
        ("Color", |focus| {
            ColorField::new("k")
                .label("Color")
                .focus_handle(focus)
                .into_any_element()
        }),
        ("Files", |focus| {
            FileUpload::new("l", "Files")
                .focus_handle(focus)
                .into_any_element()
        }),
    ];
    let handles = cx.update(|cx| controls.map(|_| cx.focus_handle()));
    let mut cx = show(cx, {
        let handles = handles.clone();
        move |_, _| {
            gpui::div()
                .children(
                    controls
                        .iter()
                        .zip(&handles)
                        .map(|((_, control), focus)| control(focus)),
                )
                .into_any_element()
        }
    });
    for ((name, _), handle) in controls.iter().zip(&handles) {
        act(&mut cx, |window, cx| handle.focus(window, cx));
        settle(&mut cx);
        let focused = focused(&mut cx);
        assert!(focused.contains(name), "{name}: {focused}");
    }
}

#[gpui_kit::test]
fn tab_continues_after_the_element_with_the_focus_is_gone(cx: &mut TestAppContext) {
    let shown = Rc::new(Cell::new(true));
    let mut cx = show(cx, {
        let shown = shown.clone();
        move |_, _| {
            let button = |id, label| Button::new(id, label).into_any_element();
            gpui::div()
                .child(button("first", "First"))
                .children(shown.get().then(|| button("second", "Second")))
                .into_any_element()
        }
    });
    press(&mut cx, &["tab"]);
    press(&mut cx, &["tab"]);
    assert!(focused(&mut cx).contains("Second"));
    shown.set(false);
    settle(&mut cx);
    press(&mut cx, &["tab"]);
    assert!(focused(&mut cx).contains("First"));
}
