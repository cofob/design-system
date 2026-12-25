use std::{cell::RefCell, rc::Rc};

use cofob_design_system::{
    AppShell, Button, LinkItem, Navbar, NavbarCollapse, Sidebar, SidebarGroup,
};
use gpui::{
    ElementId, IntoElement as _, ParentElement as _, TestAppContext, VisualTestContext, div, px,
    size,
};

use gpui_kit::test::TestWindowExt as _;

use crate::common::{act, focused, labels, nodes, press, settle, show};

type Events = Rc<RefCell<Vec<String>>>;

fn width(cx: &mut VisualTestContext, width: f32) {
    cx.simulate_resize(size(px(width), px(700.)));
    act(cx, |_, _| ());
}

fn link(label: &'static str, events: &Events) -> LinkItem {
    let events = events.clone();
    LinkItem::new(label).on_click(move |_, _, _| events.borrow_mut().push(label.into()))
}

fn sidebar(events: &Events) -> Sidebar {
    Sidebar::new("sidebar")
        .label("Team")
        .group(SidebarGroup::new([
            link("Overview", events).current(true),
            link("Inbox", events).badge("12"),
        ]))
        .group(
            SidebarGroup::new([link("Tokens", events)])
                .label("Reference")
                .collapsible(true)
                .default_open(false),
        )
}

#[gpui_kit::test]
fn sidebar_links_and_groups(cx: &mut TestAppContext) {
    let events = Events::default();
    let mut cx = show(cx, {
        let events = events.clone();
        move |_, _| sidebar(&events).into_any_element()
    });
    width(&mut cx, 1000.);
    assert_eq!(labels(&mut cx, "Navigation"), ["Team"]);
    assert_eq!(labels(&mut cx, "Link"), ["Inbox 12", "Overview"]);
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Overview");
    press(&mut cx, &["tab", "enter"]);
    assert_eq!(*events.borrow(), ["Inbox"]);
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Reference");
    assert_eq!(nodes(&mut cx, "Button")[0]["expanded"], false);
    press(&mut cx, &["space"]);
    assert_eq!(nodes(&mut cx, "Button")[0]["expanded"], true);
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Tokens");
}

#[gpui_kit::test]
fn sidebar_is_a_drawer_in_a_narrow_window(cx: &mut TestAppContext) {
    let events = Events::default();
    let mut cx = show(cx, {
        let events = events.clone();
        move |_, _| {
            AppShell::new("shell")
                .header("Header")
                .sidebar(sidebar(&events))
                .child("Content")
                .into_any_element()
        }
    });
    width(&mut cx, 600.);
    assert!(nodes(&mut cx, "Link").is_empty());
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Menu");
    press(&mut cx, &["enter"]);
    assert_eq!(labels(&mut cx, "Dialog"), ["Team"]);
    assert_eq!(focused(&mut cx), "Close menu");
    press(&mut cx, &["escape"]);
    assert_eq!(focused(&mut cx), "Menu");
    // A link closes the drawer.
    press(&mut cx, &["enter", "tab", "enter"]);
    assert_eq!(*events.borrow(), ["Overview"]);
    assert!(nodes(&mut cx, "Dialog").is_empty());
    assert_eq!(focused(&mut cx), "Menu");
    // A larger window closes it too.
    press(&mut cx, &["enter"]);
    width(&mut cx, 1000.);
    assert!(nodes(&mut cx, "Dialog").is_empty());
    assert_eq!(nodes(&mut cx, "Link").len(), 2);
    width(&mut cx, 600.);
    assert!(nodes(&mut cx, "Dialog").is_empty());
}

fn navbar(events: &Events) -> Navbar {
    let home = events.clone();
    let changes = events.clone();
    Navbar::new("navbar", "Docs")
        .on_home("Docs home", move |_, _, _| {
            home.borrow_mut().push("home".into())
        })
        .links([link("Install", events).current(true), link("API", events)])
        .actions(Button::new("search", "Search"))
        .on_open_change(move |open, _, _| changes.borrow_mut().push(open.to_string()))
}

#[gpui_kit::test]
fn navbar_links(cx: &mut TestAppContext) {
    let events = Events::default();
    let mut cx = show(cx, {
        let events = events.clone();
        move |_, _| navbar(&events).into_any_element()
    });
    width(&mut cx, 900.);
    assert_eq!(labels(&mut cx, "Navigation"), ["Main navigation"]);
    assert_eq!(labels(&mut cx, "Link"), ["API", "Docs home", "Install"]);
    press(&mut cx, &["tab", "enter", "tab", "enter", "tab"]);
    assert_eq!(*events.borrow(), ["home", "Install"]);
    assert_eq!(focused(&mut cx), "API");
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Search");
}

#[gpui_kit::test]
fn navbar_menu(cx: &mut TestAppContext) {
    let events = Events::default();
    let mut cx = show(cx, {
        let events = events.clone();
        move |_, _| {
            div()
                .child(navbar(&events))
                .child(Button::new("after", "After"))
                .into_any_element()
        }
    });
    width(&mut cx, 600.);
    assert_eq!(labels(&mut cx, "Link"), ["Docs home"]);
    press(&mut cx, &["tab", "tab"]);
    assert_eq!(focused(&mut cx), "Menu");
    press(&mut cx, &["enter", "tab"]);
    assert_eq!(focused(&mut cx), "Install");
    press(&mut cx, &["escape"]);
    assert_eq!(focused(&mut cx), "Menu");
    assert_eq!(labels(&mut cx, "Link"), ["Docs home"]);
    assert_eq!(*events.borrow(), ["true", "false"]);
    // A link closes the menu.
    events.borrow_mut().clear();
    press(&mut cx, &["enter", "tab", "tab", "enter"]);
    assert_eq!(*events.borrow(), ["true", "false", "API"]);
    assert_eq!(focused(&mut cx), "Menu");
    // The focus leaves the menu after its last element.
    press(&mut cx, &["enter", "tab", "tab", "tab"]);
    assert_eq!(focused(&mut cx), "Search");
    press(&mut cx, &["tab"]);
    assert_eq!(labels(&mut cx, "Link"), ["Docs home"]);
}

#[gpui_kit::test]
fn navbar_collapses_at_its_width(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        div()
            .child(
                Navbar::new("tablet", "Tablet")
                    .collapse_at(NavbarCollapse::Tablet)
                    .links([LinkItem::new("Shop")]),
            )
            .child(
                Navbar::new("never", "Never")
                    .collapse_at(NavbarCollapse::Never)
                    .links([LinkItem::new("Cart")]),
            )
            .into_any_element()
    });
    width(&mut cx, 1100.);
    assert_eq!(labels(&mut cx, "Link"), ["Cart", "Shop"]);
    width(&mut cx, 900.);
    assert_eq!(labels(&mut cx, "Link"), ["Cart"]);
    width(&mut cx, 400.);
    assert_eq!(labels(&mut cx, "Link"), ["Cart"]);
}

#[gpui_kit::test]
fn a_sidebar_scrolls_to_the_current_link(cx: &mut TestAppContext) {
    let current = Rc::new(RefCell::new(0));
    let mut cx = show(cx, {
        let current = current.clone();
        move |_, _| {
            let link = |index: usize| {
                LinkItem::new(format!("Page {index}")).current(index == *current.borrow())
            };
            Sidebar::new("sidebar")
                .group(SidebarGroup::new((0..100).map(link)))
                .into_any_element()
        }
    });
    width(&mut cx, 1000.);
    let place = |cx: &mut VisualTestContext, index: usize| {
        settle(cx);
        let group = ElementId::from((ElementId::from("sidebar"), "group-0"));
        let link = ElementId::from((group, index.to_string()));
        cx.update(|window, _| window.find(link).bounds())
    };
    let start = place(&mut cx, 0);
    assert!(start.top() >= px(0.));
    *current.borrow_mut() = 90;
    let link = place(&mut cx, 90);
    assert!(link.top() > px(0.) && link.bottom() < px(700.), "{link:?}");
    // The list does not move if the link is in view.
    *current.borrow_mut() = 91;
    assert_eq!(place(&mut cx, 90), link);
}
