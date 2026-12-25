use std::{cell::RefCell, rc::Rc};

use cofob_design_system::{
    Alert, Avatar, Badge, Card, CircularProgress, DescriptionItem, DescriptionList, EmptyState,
    Heading, Highlight, Kbd, Link, Meter, Progress, RelativeTime, ResponsiveImage, Skeleton, Stack,
    Stat, StatTrend, StatusIndicator, Swatch, Table, TableRow, Tag, Text, TextPart, Timeline,
    TimelineItem, Tone, TrendDirection, TrendTone,
};
use gpui::{
    ElementId, Image, ImageFormat, IntoElement as _, ParentElement as _, SharedString, Styled as _,
    TestAppContext, div, px, rgb,
};
use jiff::{Timestamp, ToSpan as _};

use gpui_kit::test::TestWindowExt as _;

use crate::common::{act, focused, labels, nodes, press, show};

#[gpui_kit::test]
fn small_elements_have_a_text(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        div()
            .child(Badge::new("Draft"))
            .child(
                StatusIndicator::new("Down")
                    .tone(Tone::Danger)
                    .animated(true),
            )
            .child(Swatch::new([rgb(0x8b5a2b)], "Walnut"))
            .child(Tag::new("tag", "design"))
            .child(Kbd::keys(["Ctrl", "K"]))
            .child(Kbd::shortcut("g n"))
            .child(Kbd::new("⇪").label("Caps Lock key"))
            .child(RelativeTime::new(Timestamp::now() - 5.minutes()))
            .child(Skeleton::new())
            .into_any_element()
    });
    assert_eq!(
        labels(&mut cx, "Label"),
        [
            "5 minutes ago",
            "Caps Lock key",
            "Control K",
            "Down",
            "Draft",
            "G then N",
            "Walnut",
            "design"
        ]
    );
}

#[gpui_kit::test]
fn relative_time_stays_current(cx: &mut TestAppContext) {
    let start = Timestamp::now();
    let mut cx = show(cx, move |_, _| {
        // The text changes to one minute after this one.
        RelativeTime::new(start - 59_900.milliseconds()).into_any_element()
    });
    assert_eq!(labels(&mut cx, "Label"), ["now"]);
    std::thread::sleep(std::time::Duration::from_millis(150));
    cx.executor()
        .advance_clock(std::time::Duration::from_millis(200));
    cx.run_until_parked();
    assert_eq!(labels(&mut cx, "Label"), ["1 minute ago"]);
}

#[gpui_kit::test]
fn tag_removes_with_the_keyboard(cx: &mut TestAppContext) {
    let removed = Rc::new(RefCell::new(0));
    let count = removed.clone();
    let mut cx = show(cx, move |_, _| {
        let count = count.clone();
        Tag::new("tag", "layout")
            .remove_label("Remove layout")
            .on_remove(move |_, _| *count.borrow_mut() += 1)
            .into_any_element()
    });
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Remove layout");
    press(&mut cx, &["enter", "space"]);
    assert_eq!(*removed.borrow(), 2);
}

#[gpui_kit::test]
fn alert_has_a_role_and_closes(cx: &mut TestAppContext) {
    let closed = Rc::new(RefCell::new(false));
    let state = closed.clone();
    let mut cx = show(cx, move |_, _| {
        let state = state.clone();
        div()
            .child(Alert::new("status").title("Saved").text("It is live."))
            .child(
                Alert::new("error")
                    .tone(Tone::Danger)
                    .text("The upload failed.")
                    .on_dismiss(move |_, _| *state.borrow_mut() = true),
            )
            .into_any_element()
    });
    assert_eq!(nodes(&mut cx, "Status").len(), 1);
    assert_eq!(nodes(&mut cx, "Alert").len(), 1);
    assert_eq!(
        labels(&mut cx, "Label"),
        ["It is live.", "Saved", "The upload failed."]
    );
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Dismiss");
    press(&mut cx, &["enter"]);
    assert!(*closed.borrow());
}

#[gpui_kit::test]
fn card_can_be_a_link(cx: &mut TestAppContext) {
    let opened = Rc::new(RefCell::new(false));
    let state = opened.clone();
    let mut cx = show(cx, move |_, _| {
        let state = state.clone();
        div()
            .child(Card::new().child(Text::new("Plain")))
            .child(Card::new().article("Release notes").child("Version 2.0"))
            .child(
                Card::new()
                    .on_click("Reports", move |_, _, _| *state.borrow_mut() = true)
                    .child("Open the weekly summary."),
            )
            .into_any_element()
    });
    assert_eq!(labels(&mut cx, "Article"), ["Release notes"]);
    assert_eq!(labels(&mut cx, "Link"), ["Reports"]);
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Reports");
    press(&mut cx, &["enter"]);
    assert!(*opened.borrow());
}

#[gpui_kit::test]
fn descriptions_and_events_are_lists(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        div()
            .child(
                DescriptionList::new("details")
                    .item(DescriptionItem::new("Maintainers", "Alex").value("Sam"))
                    .item(DescriptionItem::new("Keyboard", "€189.00").detail("Aluminum")),
            )
            .child(
                Timeline::new("order", "Order")
                    .item(TimelineItem::new("Packed").time("09:00"))
                    .item(TimelineItem::new("Sent").tone(Tone::Success))
                    .item(
                        TimelineItem::new(Link::new("open", "Arrived").href("https://example.com"))
                            .tone(Tone::Info),
                    ),
            )
            .child(EmptyState::new("No comments").description("They appear here."))
            .into_any_element()
    });
    assert_eq!(nodes(&mut cx, "DescriptionList").len(), 1);
    assert_eq!(
        labels(&mut cx, "Term"),
        ["Keyboard Aluminum", "Maintainers"]
    );
    assert_eq!(nodes(&mut cx, "Definition").len(), 3);
    assert_eq!(labels(&mut cx, "List"), ["Order"]);
    assert_eq!(nodes(&mut cx, "ListItem").len(), 3);
    assert_eq!(labels(&mut cx, "Link"), ["Arrived"]);
    assert_eq!(labels(&mut cx, "Heading"), ["No comments"]);
    assert_eq!(
        labels(&mut cx, "Label"),
        [
            "09:00",
            "Alex",
            "Information",
            "Packed",
            "Sam",
            "Success: Sent",
            "They appear here.",
            "€189.00"
        ]
    );
}

#[gpui_kit::test]
fn stat_reads_the_unit_and_the_trend(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        Stat::new("Build time", "42")
            .unit("s")
            .trend(StatTrend::new(TrendDirection::Down, "6 s").tone(TrendTone::Success))
            .description("vs last week")
            .into_any_element()
    });
    assert_eq!(
        labels(&mut cx, "Label"),
        ["42 s", "Build time", "Down, favorable: 6 s", "vs last week"]
    );
}

#[gpui_kit::test]
fn bars_have_a_value(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        div()
            .child(Progress::new("files", "Uploading").value(3.).max(4.))
            .child(Progress::new("checks", "Running checks"))
            .child(CircularProgress::new("storage", "Storage", 250.))
            .child(
                Meter::new("room", "Temperature", 21.)
                    .min(10.)
                    .max(30.)
                    .value_label("21 °C"),
            )
            .into_any_element()
    });
    let values = |nodes: Vec<serde_json::Value>| {
        let mut values: Vec<String> = nodes
            .iter()
            .map(|node| {
                format!(
                    "{} {} {}",
                    node["label"].as_str().unwrap(),
                    node["numeric_value"],
                    node["value"].as_str().unwrap_or_default()
                )
            })
            .collect();
        values.sort();
        values
    };
    assert_eq!(
        values(nodes(&mut cx, "ProgressIndicator")),
        [
            "Running checks null In progress",
            "Storage 100.0 100%",
            "Uploading 3.0 75%"
        ]
    );
    assert_eq!(values(nodes(&mut cx, "Meter")), ["Temperature 21.0 21 °C"]);
}

#[gpui_kit::test]
fn images_have_a_name(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        let image = || {
            let svg = br#"<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>"#;
            std::sync::Arc::new(Image::from_bytes(ImageFormat::Svg, svg.to_vec()))
        };
        div()
            .child(Avatar::new("Ada Lovelace"))
            .child(Avatar::new("Mira Novak").alt(""))
            .child(Avatar::new("Fox").image(image()).badge(4))
            .child(Avatar::new("Alan Turing").badge(true).badge_label("online"))
            .child(ResponsiveImage::new(image(), "A lake").caption("The lake."))
            .into_any_element()
    });
    let names: Vec<SharedString> = ["A lake", "Ada Lovelace", "Alan Turing, online", "Fox, 4"]
        .map(Into::into)
        .to_vec();
    assert_eq!(labels(&mut cx, "Image"), names);
}

/// A cell of a table is as wide as its column, also with several texts in it.
#[gpui_kit::test]
fn a_highlight_wraps_in_a_narrow_place(cx: &mut TestAppContext) {
    const TEXT: &str = "Invoices, payment methods, and refunds";
    let mut cx = show(cx, |_, _| {
        let mark = |id: &'static str| Text::new(Highlight::new(TEXT, "and").id(id));
        let part = |mark| TextPart::element(TEXT, Stack::new().min_w_0().child(mark));
        div()
            .child(div().w(px(150.)).child(mark("plain")))
            .child(div().w(px(150.)).child(Stack::new().child(mark("stack"))))
            .child(
                div().w(px(150.)).child(
                    Table::new("table", "Table")
                        .min_width(px(150.))
                        .column("Name")
                        .body([TableRow::new().cell(part(mark("cell")))]),
                ),
            )
            .into_any_element()
    });
    let widths = ["plain", "stack", "cell"].map(|id| {
        act(&mut cx, |window, _| {
            window.find(ElementId::from(id)).bounds()
        })
    });
    for bounds in widths {
        assert!(bounds.size.width <= px(150.) && bounds.size.height > px(30.));
    }
}

/// The function of an application that makes headings is one place in the source code.
#[gpui_kit::test]
fn headings_of_one_place_have_their_own_names(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        let panels = ["Incidents", "Quotas"].map(|title| div().child(Heading::new(title)));
        div().children(panels).into_any_element()
    });
    assert_eq!(labels(&mut cx, "Heading"), ["Incidents", "Quotas"]);
}
