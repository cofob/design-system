use std::{cell::RefCell, rc::Rc};

use cofob_design_system::{
    Accordion, AccordionItem, Badge, Breadcrumbs, Button, Disclosure, LinkItem, PageLink,
    PageLinks, Pagination, Stepper, StepperItem, TabItem, TabNav, Tabs, TabsActivation,
};
use gpui::{ElementId, IntoElement as _, ParentElement as _, Styled as _, TestAppContext, div, px};
use gpui_kit::test::TestWindowExt as _;

use crate::common::{act, focused, labels, nodes, press, show};

type Events = Rc<RefCell<Vec<String>>>;

#[gpui_kit::test]
fn pagination_reports_the_page(cx: &mut TestAppContext) {
    let events = Events::default();
    let reported = events.clone();
    let mut cx = show(cx, move |_, _| {
        let reported = reported.clone();
        Pagination::new("pages", 1, 9)
            .label("Results")
            .on_page_change(move |page, _, _| reported.borrow_mut().push(page.to_string()))
            .into_any_element()
    });
    assert_eq!(labels(&mut cx, "Navigation"), ["Results"]);
    assert_eq!(
        labels(&mut cx, "Button"),
        ["Next", "Page 1", "Page 2", "Page 9", "Previous"]
    );
    // The first page has no previous page.
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Page 1");
    press(&mut cx, &["tab", "enter", "tab", "tab", "space"]);
    assert_eq!(*events.borrow(), ["2", "2"]);
}

#[gpui_kit::test]
fn links_have_names_and_open(cx: &mut TestAppContext) {
    let events = Events::default();
    let reported = events.clone();
    let mut cx = show(cx, move |_, _| {
        let open = |name: &'static str| {
            let reported = reported.clone();
            move |_: &gpui::ClickEvent, _: &mut gpui::Window, _: &mut gpui::App| {
                reported.borrow_mut().push(name.to_string())
            }
        };
        div()
            .child(Breadcrumbs::new(
                "path",
                [
                    LinkItem::new("Home").on_click(open("home")),
                    LinkItem::new("Themes"),
                ],
            ))
            .child(
                PageLinks::new("around")
                    .previous(PageLink::new("Setup").on_click(open("setup")))
                    .next(PageLink::new("Forms").label("Then").on_click(open("forms"))),
            )
            .child(TabNav::new(
                "project",
                "Project",
                [
                    LinkItem::new("Overview").current(true),
                    LinkItem::new("Issues").on_click(open("issues")),
                ],
            ))
            .into_any_element()
    });
    assert_eq!(
        labels(&mut cx, "Navigation"),
        ["Breadcrumb", "Previous and next page", "Project"]
    );
    assert_eq!(
        labels(&mut cx, "Link"),
        ["Home", "Issues", "Overview", "Previous Setup", "Then Forms"]
    );
    assert_eq!(labels(&mut cx, "Label"), ["Themes"]);
    press(&mut cx, &["tab", "enter", "tab", "enter", "tab", "enter"]);
    press(&mut cx, &["tab", "tab"]);
    assert_eq!(focused(&mut cx), "Issues");
    press(&mut cx, &["enter"]);
    assert_eq!(*events.borrow(), ["home", "setup", "forms", "issues"]);
}

#[gpui_kit::test]
fn a_stepper_tells_the_states(cx: &mut TestAppContext) {
    let events = Events::default();
    let reported = events.clone();
    let mut cx = show(cx, move |_, _| {
        let reported = reported.clone();
        let steps = || {
            [
                StepperItem::new("plan", "Plan"),
                StepperItem::new("details", "Details").description("Now"),
                StepperItem::new("summary", "Summary").disabled(true),
            ]
        };
        div()
            .child(Stepper::new("still", "details", steps()).label("Order"))
            .child(
                Stepper::new("steps", "details", steps())
                    .on_step_change(move |step, _, _| reported.borrow_mut().push(step.to_string())),
            )
            .into_any_element()
    });
    assert_eq!(labels(&mut cx, "Navigation"), ["Order", "Progress"]);
    assert_eq!(
        labels(&mut cx, "Label"),
        ["Details Now", "Plan Completed", "Summary"]
    );
    assert_eq!(
        labels(&mut cx, "Button"),
        ["Details Now", "Plan Completed", "Summary"]
    );
    press(&mut cx, &["tab", "enter", "tab", "space", "tab"]);
    assert_eq!(*events.borrow(), ["plan", "details"]);
    assert_ne!(focused(&mut cx), "Summary");
}

fn tab(id: &'static str) -> TabItem {
    TabItem::new(id, id).child(Button::new(id, format!("Button {id}")))
}

#[gpui_kit::test]
fn arrow_keys_select_tabs(cx: &mut TestAppContext) {
    let events = Events::default();
    let reported = events.clone();
    let mut cx = show(cx, move |_, _| {
        let reported = reported.clone();
        Tabs::new(
            "tabs",
            "Report",
            [tab("one"), tab("two").disabled(true), tab("three")],
        )
        .on_value_change(move |value, _, _| reported.borrow_mut().push(value.to_string()))
        .into_any_element()
    });
    assert_eq!(labels(&mut cx, "TabList"), ["Report"]);
    assert_eq!(labels(&mut cx, "Tab"), ["one", "three", "two"]);
    assert_eq!(labels(&mut cx, "TabPanel"), ["one"]);
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "one");
    press(&mut cx, &["right"]);
    assert_eq!(focused(&mut cx), "three");
    assert_eq!(labels(&mut cx, "TabPanel"), ["three"]);
    press(&mut cx, &["right", "end", "home"]);
    assert_eq!(*events.borrow(), ["three", "one", "three", "one"]);
    // The tabs are one stop for Tab.
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Button one");
    press(&mut cx, &["shift-tab"]);
    assert_eq!(focused(&mut cx), "one");
}

#[gpui_kit::test]
fn manual_tabs_wait_for_enter(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        Tabs::new("tabs", "Report", [tab("one"), tab("two")])
            .activation(TabsActivation::Manual)
            .vertical()
            .into_any_element()
    });
    press(&mut cx, &["tab", "down"]);
    assert_eq!(focused(&mut cx), "two");
    assert_eq!(labels(&mut cx, "TabPanel"), ["one"]);
    press(&mut cx, &["enter"]);
    assert_eq!(labels(&mut cx, "TabPanel"), ["two"]);
}

#[gpui_kit::test]
fn tabs_with_a_key_have_the_same_selection(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        let tabs = |id: &'static str| {
            Tabs::new(
                id,
                id,
                [TabItem::new("npm", "npm"), TabItem::new("pnpm", "pnpm")],
            )
            .sync_key("manager")
        };
        div()
            .child(tabs("install"))
            .child(tabs("build"))
            .into_any_element()
    });
    press(&mut cx, &["tab", "right"]);
    assert_eq!(labels(&mut cx, "TabPanel"), ["pnpm", "pnpm"]);
}

#[gpui_kit::test]
fn long_tab_content_scrolls_with_the_keyboard(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        div()
            .h(px(200.))
            .child(
                Tabs::new(
                    "tabs",
                    "Report",
                    [TabItem::new("one", "One").child(div().h(px(900.)))],
                )
                .scrollable(),
            )
            .into_any_element()
    });
    press(&mut cx, &["tab", "tab"]);
    assert_eq!(nodes(&mut cx, "TabPanel").len(), 1);
    assert_eq!(focused(&mut cx), "One");
}

#[gpui_kit::test]
fn a_disclosure_shows_its_content(cx: &mut TestAppContext) {
    let events = Events::default();
    let reported = events.clone();
    let mut cx = show(cx, move |_, _| {
        let reported = reported.clone();
        Disclosure::new("more", "More")
            .on_open_change(move |open, _, _| reported.borrow_mut().push(open.to_string()))
            .child(Button::new("inside", "Inside"))
            .into_any_element()
    });
    assert_eq!(labels(&mut cx, "Button"), ["More"]);
    press(&mut cx, &["tab", "enter"]);
    assert_eq!(nodes(&mut cx, "Button").len(), 2);
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Inside");
    act(&mut cx, |window, cx| {
        window.click(ElementId::from((ElementId::from("more"), "trigger")), cx);
    });
    assert_eq!(labels(&mut cx, "Button"), ["More"]);
    assert_eq!(*events.borrow(), ["true", "false"]);
}

#[gpui_kit::test]
fn an_accordion_has_one_open_item(cx: &mut TestAppContext) {
    let events = Events::default();
    let reported = events.clone();
    let mut cx = show(cx, move |_, _| {
        let reported = reported.clone();
        Accordion::new(
            "questions",
            [
                AccordionItem::new("a", "First"),
                AccordionItem::new("b", "Second"),
            ],
        )
        .on_value_change(move |value, _, _| reported.borrow_mut().push(value.join(" ")))
        .into_any_element()
    });
    press(&mut cx, &["tab", "space", "tab", "enter", "enter"]);
    assert_eq!(*events.borrow(), ["a", "b", ""]);
    assert!(
        nodes(&mut cx, "Button")
            .iter()
            .all(|node| node["expanded"] == false)
    );
}

/// Without its lines, a disclosure is lower.
#[gpui_kit::test]
fn a_disclosure_has_no_lines(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        div()
            .child(Disclosure::new("lines", "Lines"))
            .child(Disclosure::new("plain", "Plain").divided(false))
            .into_any_element()
    });
    let [lines, plain] = act(&mut cx, |window, _| {
        ["lines", "plain"].map(|id| {
            let trigger = ElementId::from((ElementId::from(id), "trigger"));
            window.find(trigger).bounds().size.height
        })
    });
    assert!(plain < lines);
}

#[gpui_kit::test]
fn a_disclosure_reads_the_badge(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        Disclosure::new("incident", "The search is slow")
            .trailing(Badge::new("open"))
            .into_any_element()
    });
    assert_eq!(labels(&mut cx, "Button"), ["The search is slow, open"]);
}
