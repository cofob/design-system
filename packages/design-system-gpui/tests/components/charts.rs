use std::{cell::RefCell, rc::Rc};

use cofob_design_system::{
    Calendar, LineChart, LineChartCursorMode, LineChartSeries, Sparkline, Tone, UptimeBar,
    UptimePeriod,
};
use gpui::{
    IntoElement as _, Modifiers, MouseButton, Pixels, Point, TestAppContext, VisualTestContext,
    point, px,
};
use jiff::civil::{Date, date};

use crate::common::{act, focused, labels, nodes, press, settle, show};

/// The text of the only slider.
fn slider(cx: &mut VisualTestContext) -> String {
    let sliders = nodes(cx, "Slider");
    assert_eq!(sliders.len(), 1);
    sliders[0]["value"].as_str().unwrap_or_default().to_string()
}

fn move_to(cx: &mut VisualTestContext, position: Point<Pixels>) {
    cx.simulate_mouse_move(position, None, Modifiers::default());
    settle(cx);
}

#[gpui_kit::test]
fn a_sparkline_is_an_image(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        Sparkline::new([Some(1.), None, Some(3.)], "Requests: up from 1 to 3").into_any_element()
    });
    assert_eq!(labels(&mut cx, "Image"), ["Requests: up from 1 to 3"]);
}

#[gpui_kit::test]
fn the_uptime_bar_reads_periods(cx: &mut TestAppContext) {
    let mut cx = show(cx, |_, _| {
        let up = |label: &'static str| UptimePeriod::new(label, "Operational").tone(Tone::Success);
        UptimeBar::new(
            "bar",
            "API",
            [
                up("Monday"),
                UptimePeriod::new("Tuesday", "Down")
                    .tone(Tone::Danger)
                    .description("14 minutes"),
                up("Wednesday"),
                up("Thursday"),
            ],
        )
        .into_any_element()
    });
    settle(&mut cx);
    assert_eq!(labels(&mut cx, "Slider"), ["API"]);
    assert_eq!(slider(&mut cx), "Thursday: Operational");
    press(&mut cx, &["tab", "home", "right"]);
    assert_eq!(slider(&mut cx), "Tuesday: Down, 14 minutes");
    press(&mut cx, &["end", "right"]);
    assert_eq!(slider(&mut cx), "Thursday: Operational");
    // The pointer reads a period without a press, and the keyboard keeps its own one.
    move_to(&mut cx, point(px(20.), px(50.)));
    assert_eq!(slider(&mut cx), "Monday: Operational");
    move_to(&mut cx, point(px(20.), px(400.)));
    assert_eq!(slider(&mut cx), "Thursday: Operational");
}

type Changes = Rc<RefCell<Vec<Option<f64>>>>;

fn chart(
    cx: &mut TestAppContext,
    mode: LineChartCursorMode,
    cursor: Option<f64>,
) -> (VisualTestContext, Changes) {
    let changes = Changes::default();
    let cursor = Rc::new(RefCell::new(cursor));
    let mut cx = show(cx, {
        let changes = changes.clone();
        move |_, _| {
            let (changes, set) = (changes.clone(), cursor.clone());
            LineChart::new(
                "chart",
                "Visits by week",
                [LineChartSeries::new(
                    "Visits",
                    (0..).zip([10., 20., 30., 40., 50.]),
                )],
            )
            .cursor_mode(mode)
            .cursor(*cursor.borrow())
            .on_cursor_change(move |x, window, _| {
                changes.borrow_mut().push(x);
                *set.borrow_mut() = x;
                window.refresh();
            })
            .into_any_element()
        }
    });
    settle(&mut cx);
    (cx, changes)
}

#[gpui_kit::test]
fn a_chart_reads_values_with_the_pointer_and_the_keyboard(cx: &mut TestAppContext) {
    let (mut cx, changes) = chart(cx, LineChartCursorMode::Hover, None);
    assert_eq!(labels(&mut cx, "Slider"), ["Visits by week"]);
    assert_eq!(slider(&mut cx), "4: Visits 50");
    let width = act(&mut cx, |window, _| window.viewport_size().width);
    let at = |part: f32, y: f32| point(width * part, px(y));
    move_to(&mut cx, at(0.27, 150.));
    assert_eq!(slider(&mut cx), "1: Visits 20");
    move_to(&mut cx, at(0.27, 600.));
    assert_eq!(slider(&mut cx), "4: Visits 50");
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Visits by week");
    press(&mut cx, &["left", "left"]);
    assert_eq!(slider(&mut cx), "2: Visits 30");
    // The position of the keyboard comes back when the pointer leaves.
    move_to(&mut cx, at(0.06, 150.));
    move_to(&mut cx, at(0.06, 600.));
    assert_eq!(slider(&mut cx), "2: Visits 30");
    act(&mut cx, |window, cx| window.blur(cx));
    settle(&mut cx);
    assert_eq!(
        *changes.borrow(),
        [
            Some(1.),
            None,
            Some(4.),
            Some(3.),
            Some(2.),
            Some(0.),
            Some(2.),
            None
        ]
    );
}

#[gpui_kit::test]
fn a_press_moves_the_cursor_and_it_stays(cx: &mut TestAppContext) {
    let (mut cx, changes) = chart(cx, LineChartCursorMode::Press, Some(1.));
    let width = act(&mut cx, |window, _| window.viewport_size().width);
    let at = |part: f32, y: f32| point(width * part, px(y));
    let none = Modifiers::default();
    move_to(&mut cx, at(0.9, 150.));
    assert_eq!(slider(&mut cx), "1: Visits 20");
    cx.simulate_mouse_down(at(0.5, 150.), MouseButton::Left, none);
    // The pointer can leave the chart while it is pressed.
    cx.simulate_mouse_move(at(0.74, 600.), MouseButton::Left, none);
    cx.simulate_mouse_up(at(0.74, 600.), MouseButton::Left, none);
    move_to(&mut cx, at(0.1, 150.));
    act(&mut cx, |window, cx| window.blur(cx));
    assert_eq!(slider(&mut cx), "3: Visits 40");
    assert_eq!(*changes.borrow(), [Some(2.), Some(3.)]);
}

fn calendar(
    cx: &mut TestAppContext,
    build: impl Fn(Calendar) -> Calendar + 'static,
) -> (VisualTestContext, Rc<RefCell<Vec<String>>>) {
    let changes = Rc::new(RefCell::new(Vec::new()));
    let mut cx = show(cx, {
        let changes = changes.clone();
        move |_, _| {
            let (days, months) = (changes.clone(), changes.clone());
            build(Calendar::new("calendar"))
                .on_value_change(move |day, _, _| days.borrow_mut().push(format!("day {day}")))
                .on_month_change(move |month, _, _| {
                    months.borrow_mut().push(format!("month {month}"));
                })
                .into_any_element()
        }
    });
    settle(&mut cx);
    (cx, changes)
}

const DAY: Date = date(2026, 7, 14);

#[gpui_kit::test]
fn a_calendar_moves_and_selects_with_the_keyboard(cx: &mut TestAppContext) {
    let (mut cx, changes) = calendar(cx, |calendar| calendar.default_value(DAY));
    assert_eq!(labels(&mut cx, "Grid"), ["July 2026"]);
    assert_eq!(labels(&mut cx, "Button").len(), 33);
    press(&mut cx, &["tab", "tab", "tab"]);
    assert_eq!(focused(&mut cx), "Tuesday, July 14, 2026");
    for (key, day) in [
        ("home", "Monday, July 13, 2026"),
        ("end", "Sunday, July 19, 2026"),
        ("down", "Sunday, July 26, 2026"),
        ("right", "Monday, July 27, 2026"),
        ("down", "Monday, August 3, 2026"),
        ("shift-pageup", "Sunday, August 3, 2025"),
    ] {
        press(&mut cx, &[key]);
        assert_eq!(focused(&mut cx), day, "after {key}");
    }
    press(&mut cx, &["enter"]);
    assert_eq!(
        *changes.borrow(),
        ["month 2026-08-01", "month 2025-08-01", "day 2025-08-03"]
    );
}

#[gpui_kit::test]
fn a_calendar_keeps_the_limits(cx: &mut TestAppContext) {
    let (mut cx, changes) = calendar(cx, |calendar| {
        calendar
            .min(date(2026, 7, 6))
            .max(date(2026, 8, 14))
            .today(date(2026, 7, 6))
            .is_date_disabled(|day| day.day() == 8)
    });
    // The button for the month before is off, so the next one is first.
    press(&mut cx, &["tab"]);
    assert_eq!(focused(&mut cx), "Next month");
    press(&mut cx, &["tab", "up"]);
    assert_eq!(focused(&mut cx), "Monday, July 6, 2026");
    press(&mut cx, &["right", "right", "enter"]);
    assert_eq!(focused(&mut cx), "Wednesday, July 8, 2026");
    assert!(changes.borrow().is_empty());
    press(&mut cx, &["pagedown", "pagedown"]);
    assert_eq!(focused(&mut cx), "Friday, August 14, 2026");
}
