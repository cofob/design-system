use std::{cell::Cell, rc::Rc};

use cofob_design_system::Button;
use gpui::{IntoElement as _, ParentElement as _, TestAppContext, div};
use gpui_kit::test::TestWindowExt as _;

use crate::common::{act, nodes, show};

#[gpui_kit::test]
fn click_enter_and_space_press_the_button(cx: &mut TestAppContext) {
    let clicks = Rc::new(Cell::new(0));
    let mut cx = show(cx, {
        let clicks = clicks.clone();
        move |_, _| {
            let clicks = clicks.clone();
            Button::new("save", "Save")
                .on_click(move |_, _, _| clicks.set(clicks.get() + 1))
                .into_any_element()
        }
    });
    act(&mut cx, |window, cx| window.click("save", cx));
    assert_eq!(clicks.get(), 1);
    act(&mut cx, |window, cx| window.press("enter", cx));
    assert_eq!(clicks.get(), 2);
    act(&mut cx, |window, cx| window.press("space", cx));
    assert_eq!(clicks.get(), 3);
}

#[gpui_kit::test]
fn a_disabled_or_loading_button_does_nothing(cx: &mut TestAppContext) {
    let clicks = Rc::new(Cell::new(0));
    let mut cx = show(cx, {
        let clicks = clicks.clone();
        move |_, _| {
            let count = || {
                let clicks = clicks.clone();
                move |_: &gpui::ClickEvent, _: &mut gpui::Window, _: &mut gpui::App| {
                    clicks.set(clicks.get() + 1)
                }
            };
            div()
                .child(Button::new("off", "Off").disabled(true).on_click(count()))
                .child(Button::new("busy", "Busy").loading(true).on_click(count()))
                .child(Button::new("on", "On").on_click(count()))
                .into_any_element()
        }
    });
    act(&mut cx, |window, cx| window.click("off", cx));
    act(&mut cx, |window, cx| window.click("busy", cx));
    assert_eq!(clicks.get(), 0);
    act(&mut cx, |window, cx| window.press("tab", cx));
    act(&mut cx, |window, _| {
        assert_eq!(window.find("on").focused(), Some(true));
    });
}

#[gpui_kit::test]
fn a_button_with_an_address_opens_it(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        Button::new("prices", "Prices")
            .href("https://example.com/")
            .into_any_element()
    });
    act(&mut cx, |window, cx| window.click("prices", cx));
    assert_eq!(cx.opened_url().as_deref(), Some("https://example.com/"));
    assert_eq!(nodes(&mut cx, "Link")[0]["label"], "Prices");
}

#[gpui_kit::test]
fn screen_readers_get_the_name_and_the_state(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        div()
            .child(Button::new("save", "Save"))
            .child(
                Button::new("star", "Star")
                    .end_icon("12")
                    .accessibility_label("Star, 12"),
            )
            .child(Button::new("off", "Off").disabled(true))
            .child(Button::new("busy", "Busy").loading(true))
            .into_any_element()
    });
    let buttons = nodes(&mut cx, "Button");
    let button = |name: &str| {
        buttons
            .iter()
            .find(|node| node["label"] == name)
            .unwrap_or_else(|| panic!("no button {name} in {buttons:#?}"))
    };
    assert_eq!(buttons.len(), 4);
    button("Save");
    button("Star, 12");
    button("Off");
    button("Busy");
    act(&mut cx, |window, _| {
        assert_eq!(window.find("save").disabled(), None);
        assert_eq!(window.find("off").disabled(), Some(true));
        assert_eq!(window.find("busy").disabled(), Some(true));
    });
}
