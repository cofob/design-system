use cofob_design_system::{
    LineChart, LineChartAxis, LineChartCursorMode, LineChartReference, LineChartSeries,
    LineChartTimeField, LineChartXType, NumberFormat, NumberStyle, Slider, Stack, Tone,
    format_number,
};
use gpui::{
    AnyView, App, AppContext as _, Context, IntoElement, ParentElement as _, Render, Window,
};
use jiff::{Timestamp, ToSpan as _, tz::TimeZone};

use crate::example::{page, wide_example};

struct LineChartPage {
    cursor: Option<f64>,
    travel: f64,
}

pub fn open(_: &mut Window, cx: &mut App) -> AnyView {
    cx.new(|_| LineChartPage {
        cursor: None,
        travel: 1.4,
    })
    .into()
}

fn time(text: &str) -> Timestamp {
    text.parse().expect("the time is valid")
}

/// Values with the same time between them.
fn hourly<Y: Into<Option<f64>>>(
    start: &str,
    step: i64,
    values: impl IntoIterator<Item = Y>,
) -> Vec<(Timestamp, Option<f64>)> {
    let start = time(start);
    let values = values.into_iter().enumerate();
    values
        .map(|(index, y)| (start + (step * index as i64).hours(), y.into()))
        .collect()
}

fn weekly(label: &'static str, values: [f64; 8]) -> LineChartSeries {
    LineChartSeries::new(label, (1..).zip(values))
}

fn unit(unit: &'static str) -> impl Fn(f64) -> String {
    move |value| format!("{}{unit}", format_number(value, NumberFormat::default()))
}

fn force(peak: f64, end: f64) -> Vec<(f64, f64)> {
    let points = (0..=80).map(|index| f64::from(index) / 20.);
    points
        .map(|x| {
            let bump = peak * (-(x - 1.4_f64).powi(2) * 4.).exp();
            let wall = if x > end { (x - end) * 300. } else { 0. };
            (x, 30. + 15. * x + bump + wall)
        })
        .collect()
}

const DAY: &str = "2026-12-03T00:00Z";

impl Render for LineChartPage {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let kettle = [19., 31., 45., 58., 69., 79., 88., 95., 99.];
        let kettle = (0..).step_by(5).zip(kettle);
        let berlin = [-2., -3., -3., -4., -2., 1., 4., 5., 3., 1., 0., -1.];
        let errors = [2., 1., 0., 0., 3., 8., 21., 34., 12., 5., 3., 2.];
        let api = [
            182., 175., 170., 178., 240., 310., 420., 365., 290., 230., 205., 190.,
        ];
        let jupiter = [-12., 3., 18., 31., 42., 51., 56., 58., 56., 51., 42., 31., 18.];
        let saturn = [
            28., 31., 32., 31., 28., 23., 16., 8., -1., -10., -18., -27., -34.,
        ];
        let mars = [
            -44., -34., -23., -11., 1., 13., 24., 33., 40., 45., 46., 45., 40.,
        ];
        let level = [
            Some(62.),
            Some(64.),
            Some(63.),
            None,
            None,
            None,
            Some(58.),
            Some(57.),
            Some(55.),
            None,
            Some(52.),
            Some(51.),
        ];
        let clock = |time: Timestamp| {
            let time = time.to_zoned_datetime(TimeZone::get("Europe/Berlin").expect("a known time zone"));
            time.strftime("%H:%M").to_string()
        };
        let requests = (0..48).map(|hour| {
            let day = 1. - (f64::from(hour) * std::f64::consts::PI / 12.).cos();
            (800. + 1400. * day + f64::from(90 * (hour % 5))).round()
        });
        let error_rate = (0..48).map(|hour| {
            f64::from(if hour == 34 { 9 } else { 1 + hour % 4 }) / 1000.
        });
        let percent = |value| {
            format_number(
                value,
                NumberFormat {
                    style: NumberStyle::Percent,
                    maximum_fraction_digits: Some(1),
                    ..Default::default()
                },
            )
        };
        let set_cursor = std::rc::Rc::new(cx.processor(|page: &mut Self, cursor, _, cx| {
            page.cursor = cursor;
            cx.notify();
        }));
        let shared = move |cursor, window: &mut Window, cx: &mut App| set_cursor(cursor, window, cx);
        let travel = |value: f64| format!("{value:.1} mm");
        page(window, cx)
            .child(wide_example(
                "Basic",
                LineChart::new(
                    "basic",
                    "Water temperature",
                    [LineChartSeries::new("Kettle", kettle)],
                )
                .x_label("Minutes"),
            ))
            .child(wide_example(
                "Time axis",
                LineChart::new(
                    "time",
                    "Temperature on 3 December",
                    [LineChartSeries::new("Berlin", hourly(DAY, 2, berlin))],
                )
                .x_type(LineChartXType::Time)
                .time_zone(TimeZone::get("Europe/Berlin").expect("a known time zone"))
                .format_x(move |x| {
                    clock(Timestamp::from_millisecond(x as i64).unwrap_or_default())
                })
                .format_tick(|time, field| {
                    let format = match field {
                        LineChartTimeField::Minute => "%H:%M",
                        LineChartTimeField::Day => "%-d %b",
                        LineChartTimeField::Month => "%b",
                        LineChartTimeField::Year => "%Y",
                    };
                    time.strftime(format).to_string()
                })
                .format_y(unit("°C")),
            ))
            .child(wide_example(
                "Several series",
                LineChart::new(
                    "series",
                    "Visits by source",
                    [
                        weekly("Search", [420., 460., 455., 510., 560., 540., 610., 650.]),
                        weekly("Links", [310., 300., 340., 330., 350., 390., 380., 400.]),
                        weekly("Feed", [120., 150., 140., 180., 170., 210., 220., 260.]),
                        weekly("Newsletter", [60., 40., 220., 70., 50., 240., 60., 45.]),
                    ],
                )
                .x_label("Week"),
            ))
            .child(wide_example(
                "Area and tone",
                LineChart::new(
                    "area",
                    "Errors",
                    [LineChartSeries::new("Failed requests", hourly(DAY, 2, errors))
                        .tone(Tone::Danger)
                        .area(true)],
                )
                .x_type(LineChartXType::Time),
            ))
            .child(wide_example(
                "References",
                LineChart::new(
                    "references",
                    "Response time",
                    [LineChartSeries::new("API", hourly(DAY, 2, api))],
                )
                .x_type(LineChartXType::Time)
                .format_y(unit(" ms"))
                .references([
                    LineChartReference::new("Deployment", time("2026-12-03T09:30Z")),
                    LineChartReference::new("Maintenance", time("2026-12-03T14:00Z"))
                        .to(time("2026-12-03T17:00Z")),
                    LineChartReference::new("Limit 400 ms", 400).axis(LineChartAxis::Y),
                ]),
            ))
            .child(wide_example(
                "Names at the lines",
                LineChart::new(
                    "line-labels",
                    "Altitude of the planets",
                    [
                        LineChartSeries::new("Jupiter", hourly("2026-12-03T16:00Z", 1, jupiter)),
                        LineChartSeries::new("Saturn", hourly("2026-12-03T16:00Z", 1, saturn))
                            .muted(true),
                        LineChartSeries::new("Mars", hourly("2026-12-03T16:00Z", 1, mars))
                            .muted(true),
                    ],
                )
                .x_type(LineChartXType::Time)
                .min_y(0.)
                .max_y(80.)
                .format_y(unit("°"))
                .show_line_labels(true)
                .references([
                    LineChartReference::new("Dark", time("2026-12-03T18:00Z"))
                        .to(time("2026-12-04T04:30Z")),
                ]),
            ))
            .child(wide_example(
                "Gaps",
                LineChart::new(
                    "gaps",
                    "Water level",
                    [LineChartSeries::new("Bridge", hourly(DAY, 2, level))],
                )
                .x_type(LineChartXType::Time)
                .min_y(40.)
                .empty_label("No measurement")
                .format_y(unit(" cm")),
            ))
            .child(wide_example(
                "Shared cursor",
                Stack::new()
                    .child(
                        LineChart::new(
                            "requests",
                            "Requests by hour",
                            [
                                LineChartSeries::new(
                                    "Requests",
                                    hourly("2026-12-02T00:00Z", 1, requests),
                                )
                                .area(true),
                            ],
                        )
                        .x_type(LineChartXType::Time)
                        .cursor(self.cursor)
                        .on_cursor_change(shared.clone())
                        .axis_width(48.),
                    )
                    .child(
                        LineChart::new(
                            "errors",
                            "Errors by hour",
                            [
                                LineChartSeries::new(
                                    "Error rate",
                                    hourly("2026-12-02T00:00Z", 1, error_rate),
                                )
                                .tone(Tone::Danger),
                            ],
                        )
                        .x_type(LineChartXType::Time)
                        .format_y(percent)
                        .cursor(self.cursor)
                        .on_cursor_change(shared)
                        .axis_width(48.)
                        .height(80.),
                    ),
            ))
            .child(wide_example(
                "Cursor by press",
                Stack::new()
                    .child(
                        LineChart::new(
                            "press",
                            "Force of a switch",
                            [
                                LineChartSeries::new("Brown", force(20., 3.8)),
                                LineChartSeries::new("Red", force(0., 3.7)).muted(true),
                                LineChartSeries::new("Blue", force(32., 3.9)).muted(true),
                            ],
                        )
                        .label_hidden(true)
                        .y_label("Force")
                        .x_label("Travel")
                        .references([LineChartReference::new("Registers at 1.9 mm", 1.9)])
                        .max_y(100.)
                        .format_x(travel)
                        .format_y(|value| format!("{} gf", value.round()))
                        .step(0.1)
                        .cursor_mode(LineChartCursorMode::Press)
                        .cursor(self.travel)
                        .on_cursor_change(cx.processor(|page, travel: Option<f64>, _, cx| {
                            page.travel = travel.unwrap_or(0.);
                            cx.notify();
                        })),
                    )
                    .child(
                        Slider::new("travel", "Travel")
                            .min(0.)
                            .max(4.)
                            .step(0.1)
                            .value(self.travel)
                            .format_value(travel)
                            .on_value_change(cx.processor(|page, travel, _, cx| {
                                page.travel = travel;
                                cx.notify();
                            })),
                    ),
            ))
    }
}
