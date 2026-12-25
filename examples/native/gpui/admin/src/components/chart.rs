use cofob_design_system::{
    Inline, Justify, LineChart, LineChartSeries, LineChartXType, SegmentedControl, Size, Stack,
    Table, TableCell, TableColumn, TableHeaderTone, TableRow, Tone,
};
use gpui::{
    AnyElement, App, ElementId, Entity, IntoElement, ParentElement as _, RenderOnce, SharedString,
    Window, rems,
};

use super::{
    small_text,
    traffic::{Total, last},
};
use crate::{
    format::{self, Format},
    store::Store,
    types::Hour,
};

/// Requests and error rate for each hour, as a chart or a table.
#[derive(IntoElement)]
pub struct TrafficChart {
    id: ElementId,
    hours: Vec<Hour>,
}

struct View {
    range: SharedString,
    table: bool,
    /// The two charts have one cursor.
    cursor: Option<f64>,
}

impl TrafficChart {
    pub fn new(id: impl Into<ElementId>, hours: Vec<Hour>) -> Self {
        Self {
            id: id.into(),
            hours,
        }
    }
}

impl RenderOnce for TrafficChart {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let state = window.use_keyed_state(self.id.clone(), cx, |_, _| View {
            range: "24".into(),
            table: false,
            cursor: None,
        });
        let view = state.read(cx);
        let hours = last(&self.hours, view.range.parse().unwrap_or(24));
        let total: Total = hours.iter().collect();
        let range = SegmentedControl::new("range", "Time range")
            .label_hidden(true)
            .size(Size::Sm)
            .options([("24", "24 hours"), ("72", "3 days"), ("168", "7 days")])
            .value(view.range.clone())
            .on_value_change({
                let state = state.clone();
                move |range, _, cx| {
                    state.update(cx, |view, cx| {
                        view.range = range.clone();
                        view.cursor = None;
                        cx.notify();
                    });
                }
            });
        let kind = SegmentedControl::new("view", "View")
            .label_hidden(true)
            .size(Size::Sm)
            .options([("chart", "Chart"), ("table", "Table")])
            .value(if view.table { "table" } else { "chart" })
            .on_value_change({
                let state = state.clone();
                move |kind, _, cx| {
                    state.update(cx, |view, cx| {
                        view.table = kind == "table";
                        cx.notify();
                    });
                }
            });
        let format = Store::get(cx).format();
        let content = if view.table {
            table(hours, &format)
        } else {
            plots(hours, view.cursor, &state, &format)
        };
        let sum = format!(
            "{} requests, {} errors",
            format::number(total.requests as f64),
            format::percent(total.error_rate(), 2)
        );
        Stack::new()
            .child(
                Inline::new()
                    .justify(Justify::Between)
                    .child(range)
                    .child(kind),
            )
            .child(small_text(sum))
            .child(content)
    }
}

/// The part of the requests of one hour that failed.
fn error_rate(hour: &Hour) -> f64 {
    [*hour].iter().collect::<Total>().error_rate()
}

/// Two plots with one cursor: requests and error rate.
fn plots(hours: &[Hour], cursor: Option<f64>, state: &Entity<View>, format: &Format) -> AnyElement {
    let chart = |id: &'static str, label: &'static str, series| {
        let state = state.clone();
        LineChart::new(id, label, [series])
            .label_hidden(true)
            .x_type(LineChartXType::Time)
            .time_zone(format.time_zone.clone())
            // Both plots need the same space for the texts of the axis.
            .axis_width(64.)
            .cursor(cursor)
            .on_cursor_change(move |cursor, _, cx| {
                state.update(cx, |view, cx| {
                    view.cursor = cursor;
                    cx.notify();
                });
            })
    };
    let requests = hours
        .iter()
        .map(|hour| (hour.time, f64::from(hour.requests)));
    let requests = LineChartSeries::new("Requests", requests).area(true);
    let errors = hours.iter().map(|hour| (hour.time, error_rate(hour)));
    let errors = LineChartSeries::new("Error rate", errors).tone(Tone::Danger);
    let mut error_chart = chart("errors", "Error rate by hour", errors)
        .height(64.)
        .format_y(|value| format::percent(value, 2));
    if hours.iter().all(|hour| error_rate(hour) < 0.01) {
        // Without this, a chart of very few errors looks like a chart of many.
        error_chart = error_chart.max_y(0.01);
    }
    Stack::new()
        .child(chart("requests", "Requests by hour", requests).height(176.))
        .child(error_chart)
        .into_any_element()
}

fn table(hours: &[Hour], format: &Format) -> AnyElement {
    let (rows, format) = (hours.to_vec(), format.clone());
    Table::new("hours", "Requests by hour")
        .header_tone(TableHeaderTone::Muted)
        .striped(false)
        .min_width(rems(24.))
        .max_height(rems(22.))
        .column(TableColumn::new("Hour").row_header())
        .column(TableColumn::new("Requests").numeric())
        .column(TableColumn::new("Errors").numeric())
        .column(TableColumn::new("Error rate").numeric())
        .rows(rows.len(), move |index, _, _| {
            let hour = &rows[rows.len() - 1 - index];
            TableRow::new()
                .cell(TableCell::from(format.hour(hour.time)))
                .cell(TableCell::from(format::number(hour.requests)))
                .cell(TableCell::from(format::number(hour.errors)))
                .cell(TableCell::from(format::percent(error_rate(hour), 2)))
        })
        .into_any_element()
}
