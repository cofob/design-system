//! What a [`super::LineChart`] shows, with the rules of the web package. Places are parts from 0 to 1, from the left and
//! from the top.

use gpui::SharedString;
use jiff::{Timestamp, ZonedDateTime, tz::TimeZone};

use super::{
    LineChartAxis, LineChartReference, LineChartSeries, LineChartXType,
    time_ticks::{Clock, LineChartTimeField, time_ticks},
};
use crate::components::{
    format::{NumberFormat, format_number},
    tone::Tone,
};

pub(super) type FormatNumber = Box<dyn Fn(f64) -> String>;
pub(super) type FormatTick = Box<dyn Fn(&ZonedDateTime, LineChartTimeField) -> String>;

pub(super) struct Model {
    pub(super) series: Vec<LineChartSeries>,
    pub(super) references: Vec<LineChartReference>,
    pub(super) x_type: LineChartXType,
    pub(super) format_x: Option<FormatNumber>,
    pub(super) format_y: Option<FormatNumber>,
    pub(super) format_tick: Option<FormatTick>,
    pub(super) x_label: Option<SharedString>,
    pub(super) min_y: Option<f64>,
    pub(super) max_y: Option<f64>,
    pub(super) step: Option<f64>,
    pub(super) show_line_labels: bool,
    pub(super) empty_label: SharedString,
    pub(super) time_zone: TimeZone,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(super) enum Side {
    Start,
    Center,
    End,
}

#[derive(Debug)]
pub(super) struct Tick {
    pub(super) position: f32,
    pub(super) label: SharedString,
    pub(super) side: Side,
}

/// The parts of a line that the values make.
pub(super) struct Line {
    pub(super) tone: Option<Tone>,
    /// The number that sets the color and the dash. A muted series has none.
    pub(super) slot: Option<usize>,
    pub(super) runs: Vec<Vec<(f32, f32)>>,
    pub(super) areas: Vec<Vec<(f32, f32)>>,
    /// Values without a neighbor.
    pub(super) dots: Vec<(f32, f32)>,
}

pub(super) struct Mark {
    pub(super) label: SharedString,
    pub(super) axis: LineChartAxis,
    pub(super) position: f32,
    /// The length of a band. A line has none.
    pub(super) size: Option<f32>,
    pub(super) side: Side,
    /// The text is below a line that is near the top.
    pub(super) below: bool,
    /// The line of text above the plot for a mark on the horizontal axis.
    pub(super) row: usize,
}

pub(super) struct LineName {
    pub(super) label: SharedString,
    pub(super) muted: bool,
    pub(super) x: f32,
    pub(super) y: f32,
    pub(super) below: bool,
}

pub(super) struct Drawing {
    pub(super) lines: Vec<Line>,
    pub(super) x_ticks: Vec<Tick>,
    pub(super) y_ticks: Vec<Tick>,
    pub(super) marks: Vec<Mark>,
    /// The lines of text above the plot.
    pub(super) mark_rows: usize,
    pub(super) names: Vec<LineName>,
    /// The positions that the cursor can have.
    pub(super) positions: Vec<f64>,
    /// The height of zero, where areas end.
    pub(super) baseline: f32,
    /// The letters that the longest value of each series needs, so that the legend does not move.
    pub(super) value_widths: Vec<usize>,
    pub(super) reading: Reading,
}

pub(super) struct ReadValue {
    pub(super) label: SharedString,
    pub(super) tone: Option<Tone>,
    pub(super) slot: Option<usize>,
    pub(super) text: SharedString,
    pub(super) position: Option<f32>,
}

/// The values at the cursor. Without a cursor, they are the last ones.
pub(super) struct Reading {
    pub(super) active: bool,
    /// The index of the nearest position.
    pub(super) index: usize,
    pub(super) position: f32,
    pub(super) text: SharedString,
    pub(super) values: Vec<ReadValue>,
    /// The position and the values in one sentence.
    pub(super) value_text: SharedString,
}

/// Pairs of a color and a dash that a reader can tell apart.
const SLOTS: usize = 8;

/// The digits of a number that calculations with it do not change.
fn clean(value: f64) -> f64 {
    format!("{value:.11e}").parse().unwrap_or(value)
}

/// The width of a text in letters M, a little too large.
fn text_width(text: &str) -> f64 {
    text.chars()
        .map(|letter| match letter {
            '\u{2e81}'.. => 1.,
            ' ' | '\u{a0}' | '.' | ',' | ':' | ';' | '\'' | '|' | 'i' | 'l' | 'j' => 0.34,
            _ => 0.62,
        })
        .sum()
}

/// The smallest of 1, 2, 2.5, 5, 10, and so on that is not less than the value.
fn nice_step(value: f64) -> f64 {
    let power = 10_f64.powf(value.log10().floor());
    let factor = [1., 2., 2.5, 5.]
        .into_iter()
        .find(|factor| factor * power >= value * (1. - 1e-9))
        .unwrap_or(10.);
    clean(factor * power)
}

fn multiples(start: f64, end: f64, step: f64) -> Vec<f64> {
    let first = (start / step - 1e-9).ceil() as i64;
    let last = (end / step + 1e-9).floor() as i64;
    (first..=last)
        .map(|index| clean(index as f64 * step))
        .collect()
}

fn nearest(values: &[f64], value: f64) -> usize {
    let after = values.partition_point(|known| *known <= value);
    let Some(index) = after.checked_sub(1) else {
        return 0;
    };
    match values.get(after) {
        Some(next) if next - value < value - values[index] => after,
        _ => index,
    }
}

/// The index of the position at a part of the width.
pub(super) fn index_at(positions: &[f64], part: f32) -> Option<usize> {
    let (first, last) = (positions.first()?, positions.last()?);
    Some(nearest(positions, first + f64::from(part) * (last - first)))
}

type Point = (f64, f64);

/// Adds the points where a line crosses the limits, so that it ends exactly at the edge of the plot.
fn add_crossings(run: &[Point], min: f64, max: f64) -> Vec<Point> {
    let mut result: Vec<Point> = Vec::with_capacity(run.len());
    for (index, point) in run.iter().enumerate() {
        if let Some(before) = index.checked_sub(1).map(|index| run[index]) {
            let mut parts: Vec<f64> = [min, max]
                .into_iter()
                .map(|limit| (limit - before.1) / (point.1 - before.1))
                .filter(|part| *part > 0. && *part < 1.)
                .collect();
            parts.sort_by(f64::total_cmp);
            result.extend(parts.into_iter().map(|part| {
                (
                    before.0 + part * (point.0 - before.0),
                    before.1 + part * (point.1 - before.1),
                )
            }));
        }
        result.push(*point);
    }
    result
}

/// Points next to each other that are not `None`.
fn split(points: impl IntoIterator<Item = Option<Point>>) -> Vec<Vec<Point>> {
    let mut runs = vec![Vec::new()];
    for point in points {
        match point {
            Some(point) => runs.last_mut().expect("one run").push(point),
            None => runs.push(Vec::new()),
        }
    }
    runs.retain(|run| !run.is_empty());
    runs
}

/// The value of a series at a position, also between two points.
fn value_at(series: &LineChartSeries, x: f64) -> Option<f64> {
    let points = &series.points;
    let after = points.partition_point(|point| point.x <= x);
    let point = points[after.checked_sub(1)?];
    if point.x == x {
        return point.y;
    }
    let next = points.get(after)?;
    let (from, to) = (point.y?, next.y?);
    Some(from + (x - point.x) / (next.x - point.x) * (to - from))
}

struct Formats<'a> {
    model: &'a Model,
    daily: bool,
    long: bool,
}

impl<'a> Formats<'a> {
    fn new(model: &'a Model, positions: &[f64]) -> Self {
        let clock = Clock(&model.time_zone);
        let time = model.x_type == LineChartXType::Time;
        let length = positions.last().unwrap_or(&0.) - positions.first().unwrap_or(&0.);
        Self {
            model,
            daily: time
                && !positions.is_empty()
                && positions.iter().all(|x| clock.is_midnight(*x as i64)),
            long: length > 300. * 86_400_000.,
        }
    }

    fn zoned(&self, time: f64) -> ZonedDateTime {
        Timestamp::from_millisecond(time as i64)
            .unwrap_or_default()
            .to_zoned_datetime(self.model.time_zone.clone())
    }

    fn position(&self, x: f64) -> String {
        if let Some(format) = &self.model.format_x {
            return format(x);
        }
        if self.model.x_type == LineChartXType::Number {
            return format_number(x, NumberFormat::default());
        }
        let format = match (self.daily, self.long) {
            (true, _) => "%b %-d, %Y",
            (false, true) => "%b %-d, %Y, %-I:%M %p",
            (false, false) => "%b %-d, %-I:%M %p",
        };
        self.zoned(x).strftime(format).to_string()
    }

    fn tick(&self, time: i64, field: LineChartTimeField) -> String {
        let time = self.zoned(time as f64);
        if let Some(format) = &self.model.format_tick {
            return format(&time, field);
        }
        let format = match field {
            LineChartTimeField::Minute => "%-I:%M %p",
            LineChartTimeField::Day => "%b %-d",
            LineChartTimeField::Month => "%b",
            LineChartTimeField::Year => "%Y",
        };
        time.strftime(format).to_string()
    }

    fn value(&self, value: f64) -> String {
        match &self.model.format_y {
            Some(format) => format(value),
            None => format_number(value, NumberFormat::default()),
        }
    }
}

/// Moves the text of the first and of the last tick into the plot. `None` when the texts are too close.
fn place_ticks(ticks: Vec<(f64, String)>, width: f64, distance: f64) -> (Vec<Tick>, bool) {
    let (mut previous_end, mut previous_center) = (f64::NEG_INFINITY, f64::NEG_INFINITY);
    let mut fit = true;
    let ticks = ticks
        .into_iter()
        .map(|(position, label)| {
            let size = text_width(&label);
            let center = position * width;
            let (side, start) = if center - size / 2. < -1.5 {
                (Side::Start, center)
            } else if center + size / 2. > width {
                (Side::End, center - size)
            } else {
                (Side::Center, center - size / 2.)
            };
            fit &= start >= previous_end + 1. && center >= previous_center + distance;
            (previous_end, previous_center) = (start + size, center);
            Tick {
                position: position as f32,
                label: label.into(),
                side,
            }
        })
        .collect();
    (ticks, fit)
}

/// The limits of the plot.
struct Range {
    x: (f64, f64),
    y: (f64, f64),
}

impl Range {
    fn part_x(&self, x: f64) -> f64 {
        let (min, max) = self.x;
        if max > min {
            (x - min) / (max - min)
        } else {
            0.5
        }
    }

    fn part_y(&self, y: f64) -> f64 {
        let (min, max) = self.y;
        (max - y) / (max - min)
    }

    fn point(&self, (x, y): Point) -> (f32, f32) {
        (self.part_x(x) as f32, self.part_y(y) as f32)
    }

    fn contains(&self, y: f64) -> bool {
        let (min, max) = self.y;
        let edge = 1e-9 * (max - min);
        y >= min - edge && y <= max + edge
    }
}

/// Calculates the chart for a plot with this size in letters M.
pub(super) fn draw(model: &Model, (width, height): (f64, f64), cursor: Option<f64>) -> Drawing {
    let (width, height) = (width.floor().max(1.), height.floor().max(1.));
    let series = &model.series;
    // The legend and the cursor read the quiet lines only when there are no others.
    let read: Vec<&LineChartSeries> = if series.iter().all(|series| series.muted) {
        series.iter().collect()
    } else {
        series.iter().filter(|series| !series.muted).collect()
    };

    let points = || series.iter().flat_map(|series| &series.points);
    let smallest = |values: &mut dyn Iterator<Item = f64>| values.fold(f64::INFINITY, f64::min);
    let largest = |values: &mut dyn Iterator<Item = f64>| values.fold(f64::NEG_INFINITY, f64::max);
    let empty = points().next().is_none();
    let x = if empty {
        (0., 0.)
    } else {
        (
            smallest(&mut points().map(|point| point.x)),
            largest(&mut points().map(|point| point.x)),
        )
    };
    let values = || {
        let references = model.references.iter().filter_map(|reference| {
            (reference.axis == LineChartAxis::Y).then_some([Some(reference.from), reference.to])
        });
        points()
            .filter_map(|point| point.y)
            .chain(references.flatten().flatten())
    };
    let (low, high) = (smallest(&mut values()), largest(&mut values()));

    // Values start at zero, unless some are below it.
    let mut min = model.min_y.unwrap_or(low.min(0.));
    let mut max = model
        .max_y
        .unwrap_or(high.max(if min < 0. { 0. } else { min }));
    if !min.is_finite() {
        min = 0.;
    }
    if !max.is_finite() || max <= min {
        max = min + 1.;
    }
    let y_step = nice_step((max - min) / (height / 3.).floor().clamp(1., 6.));
    if model.min_y.is_none() {
        min = clean((min / y_step + 1e-9).floor() * y_step);
    }
    if model.max_y.is_none() {
        max = clean((max / y_step - 1e-9).ceil() * y_step);
    }
    let range = Range { x, y: (min, max) };

    let positions = positions(model, &read, x, empty);
    let formats = Formats::new(model, &positions);
    let y_ticks = multiples(min, max, y_step)
        .into_iter()
        .map(|value| Tick {
            position: range.part_y(value) as f32,
            label: formats.value(value).into(),
            side: Side::Center,
        })
        .collect();
    let x_ticks = if empty {
        Vec::new()
    } else {
        x_ticks(model, &formats, &positions, x, width)
    };
    let (marks, mark_rows) = marks(model, &range, width, empty);
    let slots = slots(series);
    let reading = read_at(&read, &formats, &range, &positions, cursor, &|entry| {
        let index = series.iter().position(|series| std::ptr::eq(series, entry));
        index.and_then(|index| slots[index])
    });
    let mut lines: Vec<Line> = series
        .iter()
        .zip(&slots)
        .map(|(series, slot)| line(series, *slot, &range))
        .collect();
    // The quiet lines are behind the others.
    lines.sort_by_key(|line| line.slot.is_some());
    Drawing {
        lines,
        x_ticks,
        y_ticks,
        marks,
        mark_rows,
        names: if model.show_line_labels {
            names(series, &range, (width, height))
        } else {
            Vec::new()
        },
        baseline: range.part_y(0_f64.clamp(min, max)) as f32,
        value_widths: read
            .iter()
            .map(|series| {
                // 200 points are enough to find the longest text.
                let step = series.points.len().div_ceil(200).max(1);
                let sample = series
                    .points
                    .iter()
                    .step_by(step)
                    .chain(series.points.last());
                sample
                    .map(|point| match point.y {
                        Some(y) => formats.value(y).chars().count(),
                        None => model.empty_label.chars().count(),
                    })
                    .max()
                    .unwrap_or(0)
            })
            .collect(),
        reading,
        positions,
    }
}

/// The numbers of the series that are not muted.
fn slots(series: &[LineChartSeries]) -> Vec<Option<usize>> {
    let mut slot = 0;
    series
        .iter()
        .map(|series| {
            (!series.muted).then(|| {
                slot += 1;
                (slot - 1) % SLOTS
            })
        })
        .collect()
}

fn line(series: &LineChartSeries, slot: Option<usize>, range: &Range) -> Line {
    let mut line = Line {
        tone: series.tone,
        slot,
        runs: Vec::new(),
        areas: Vec::new(),
        dots: Vec::new(),
    };
    let points = series.points.iter();
    for run in split(points.map(|point| Some((point.x, point.y?)))) {
        let complete = add_crossings(&run, range.y.0, range.y.1);
        let inside = complete
            .iter()
            .map(|point| range.contains(point.1).then_some(*point));
        for part in split(inside) {
            let part: Vec<_> = part.into_iter().map(|point| range.point(point)).collect();
            if part.len() > 1 {
                line.runs.push(part);
            } else if run.len() == 1 {
                line.dots.push(part[0]);
            }
        }
        if series.area && run.len() > 1 {
            let edge = complete.into_iter();
            line.areas.push(
                edge.map(|(x, y)| range.point((x, y.clamp(range.y.0, range.y.1))))
                    .collect(),
            );
        }
    }
    line
}

fn positions(model: &Model, read: &[&LineChartSeries], x: (f64, f64), empty: bool) -> Vec<f64> {
    if empty {
        return Vec::new();
    }
    let (min, max) = x;
    if let Some(step) = model.step.filter(|step| *step > 0.) {
        let count = ((max - min) / step + 1e-9).floor() as usize;
        // The rounding must not move a position out of the chart.
        let mut positions: Vec<f64> = (0..=count)
            .map(|index| clean(min + index as f64 * step).clamp(min, max))
            .collect();
        if max - positions[count] > step * 1e-6 {
            positions.push(max);
        }
        return positions;
    }
    let points = read.iter().flat_map(|series| &series.points);
    let mut positions: Vec<f64> = points.map(|point| point.x).collect();
    positions.sort_by(f64::total_cmp);
    positions.dedup();
    positions
}

fn x_ticks(
    model: &Model,
    formats: &Formats,
    positions: &[f64],
    (min, max): (f64, f64),
    width: f64,
) -> Vec<Tick> {
    let distance = if width < 40. { 4. } else { 5. };
    let limit = width / distance + 1.;
    let part = |x: f64| {
        if max > min {
            (x - min) / (max - min)
        } else {
            0.5
        }
    };
    let candidates: Box<dyn Iterator<Item = Vec<(f64, String)>>> = match model.x_type {
        LineChartXType::Time => Box::new(
            time_ticks(min as i64, max as i64, &model.time_zone, limit).map(|ticks| {
                let ticks = ticks.into_iter();
                ticks
                    .map(|(time, field)| (part(time as f64), formats.tick(time, field)))
                    .collect()
            }),
        ),
        LineChartXType::Number if min == max => {
            Box::new(std::iter::once(vec![(0.5, formats.position(min))]))
        }
        LineChartXType::Number => {
            // A tick between two points, such as week 1.5, would have no meaning.
            let smallest = if model.step.is_none() && positions.len() > 2 {
                let steps = positions.windows(2).map(|pair| pair[1] - pair[0]);
                steps.fold(f64::INFINITY, f64::min)
            } else {
                0.
            };
            let first = nice_step(((max - min) / limit).max(smallest));
            let steps = std::iter::successors(Some(first), |step| Some(nice_step(step * 1.01)));
            Box::new(
                steps
                    .take_while(move |step| *step <= max - min)
                    .map(move |step| {
                        let values = multiples(min, max, step).into_iter();
                        values
                            .map(|value| (part(value), formats.position(value)))
                            .collect()
                    }),
            )
        }
    };
    let mut result = Vec::new();
    for candidate in candidates {
        if candidate.is_empty() {
            break;
        }
        let (ticks, fit) = place_ticks(candidate, width, distance);
        result = ticks;
        if fit {
            break;
        }
        result.truncate(1);
    }
    result
}

fn marks(model: &Model, range: &Range, width: f64, empty: bool) -> (Vec<Mark>, usize) {
    let mut row_ends: Vec<f64> = Vec::new();
    let mut marks = Vec::new();
    for reference in &model.references {
        let horizontal = reference.axis == LineChartAxis::X;
        let (min, max) = if horizontal { range.x } else { range.y };
        let other = reference.to.unwrap_or(reference.from);
        let (start, end) = (reference.from.min(other), reference.from.max(other));
        if empty || start > max || end < min {
            continue;
        }
        let edges = [start.max(min), end.min(max)].map(|edge| {
            if horizontal {
                range.part_x(edge)
            } else {
                range.part_y(edge)
            }
        });
        let position = edges[0].min(edges[1]);
        let mut mark = Mark {
            label: reference.label.clone(),
            axis: reference.axis,
            position: position as f32,
            size: reference
                .to
                .map(|_| (edges[0].max(edges[1]) - position) as f32),
            side: Side::Start,
            below: !horizontal && position < 0.1,
            row: 0,
        };
        if horizontal {
            let text = text_width(&reference.label) + 1.;
            let at = position * width;
            if at + text > width {
                mark.side = Side::End;
            }
            let left = if mark.side == Side::End {
                at - text
            } else {
                at
            };
            mark.row = row_ends
                .iter()
                .position(|end| *end <= left)
                .unwrap_or(row_ends.len());
            if mark.row == row_ends.len() {
                row_ends.push(0.);
            }
            row_ends[mark.row] = left + text;
        }
        marks.push(mark);
    }
    (marks, row_ends.len())
}

/// The names of the lines, where there is space.
fn names(series: &[LineChartSeries], range: &Range, (width, height): (f64, f64)) -> Vec<LineName> {
    let mut boxes: Vec<(f64, f64, f64)> = Vec::new();
    let mut names = Vec::new();
    let mut ordered: Vec<&LineChartSeries> = series.iter().collect();
    ordered.sort_by_key(|series| series.muted);
    for series in ordered {
        let half = text_width(&series.label) / 2. + 0.5;
        // The name is at the highest point, but not at the edge.
        let points = series.points.iter().filter_map(|point| {
            let y = point.y.filter(|y| range.contains(*y))?;
            let x = range.part_x(point.x) * width;
            (x >= half && x <= width - half).then(|| (x, range.part_y(y) * height))
        });
        let Some((x, y)) = points.reduce(|best, point| if point.1 < best.1 { point } else { best })
        else {
            continue;
        };
        let below = y < 1.5;
        let middle = if below { y + 1. } else { y - 1. };
        let hidden = boxes.iter().any(|(other_x, other_y, other_half)| {
            (other_x - x).abs() < other_half + half && (other_y - middle).abs() < 1.4
        });
        if hidden {
            continue;
        }
        boxes.push((x, middle, half));
        names.push(LineName {
            label: series.label.clone(),
            muted: series.muted,
            x: (x / width) as f32,
            y: (y / height) as f32,
            below,
        });
    }
    names
}

fn read_at(
    read: &[&LineChartSeries],
    formats: &Formats,
    range: &Range,
    positions: &[f64],
    cursor: Option<f64>,
    slot: &dyn Fn(&LineChartSeries) -> Option<usize>,
) -> Reading {
    let inside = cursor.filter(|x| !positions.is_empty() && *x >= range.x.0 && *x <= range.x.1);
    let at = inside.or(positions.last().copied()).unwrap_or(0.);
    let text = if positions.is_empty() {
        String::new()
    } else {
        let position = formats.position(at);
        match &formats.model.x_label {
            Some(label) => format!("{label} {position}"),
            None => position,
        }
    };
    let values: Vec<ReadValue> = read
        .iter()
        .map(|series| {
            let value = value_at(series, at);
            ReadValue {
                label: series.label.clone(),
                tone: series.tone,
                slot: slot(series),
                text: match value {
                    Some(value) => formats.value(clean(value)).into(),
                    None => formats.model.empty_label.clone(),
                },
                position: value
                    .filter(|value| range.contains(*value))
                    .map(|value| range.part_y(value) as f32),
            }
        })
        .collect();
    let texts: Vec<String> = values
        .iter()
        .map(|value| format!("{} {}", value.label, value.text))
        .collect();
    Reading {
        active: inside.is_some(),
        index: nearest(positions, at),
        position: range.part_x(at) as f32,
        value_text: format!("{text}: {}", texts.join(", ")).into(),
        text: text.into(),
        values,
    }
}

#[cfg(test)]
mod tests {
    use jiff::tz::TimeZone;

    use super::{
        super::{LineChart, LineChartAxis, LineChartReference, LineChartSeries, LineChartXType},
        Drawing, Tick, draw,
    };

    const HOUR: i64 = 3_600_000;
    /// 3 December 2026, 05:00 UTC.
    const START: i64 = 1_796_274_000_000;
    const NARROW: (f64, f64) = (20., 20.);
    const WIDE: (f64, f64) = (60., 20.);

    fn series(label: &'static str, values: &[f64]) -> LineChartSeries {
        LineChartSeries::new(label, (0..).zip(values.iter().copied()))
    }

    fn chart(series: impl IntoIterator<Item = LineChartSeries>) -> LineChart {
        LineChart::new("chart", "Chart", series)
    }

    fn read(chart: &LineChart, cursor: Option<f64>) -> String {
        draw(&chart.model, NARROW, cursor)
            .reading
            .value_text
            .to_string()
    }

    fn texts(ticks: &[Tick]) -> Vec<&str> {
        ticks.iter().map(|tick| tick.label.as_ref()).collect()
    }

    fn hours(start: i64, hours: impl IntoIterator<Item = i64>) -> LineChart {
        let points = hours
            .into_iter()
            .map(|hour| ((start + hour * HOUR) as f64, 1.));
        chart([LineChartSeries::new("A", points)])
            .x_type(LineChartXType::Time)
            .time_zone(TimeZone::get("Europe/Berlin").unwrap())
            .format_tick(|time, field| {
                let clock = field == super::LineChartTimeField::Minute;
                time.strftime(if clock { "%H:%M" } else { "%-d %b" })
                    .to_string()
            })
    }

    #[test]
    fn values_start_at_zero_with_round_steps() {
        let Drawing { y_ticks, .. } = draw(&chart([series("A", &[3., 88.])]).model, NARROW, None);
        assert_eq!(texts(&y_ticks), ["0", "20", "40", "60", "80", "100"]);
        let below = chart([series("A", &[-3., 5.])]);
        let below = draw(&below.model, NARROW, None);
        assert_eq!(texts(&below.y_ticks), ["-4", "-2", "0", "2", "4", "6"]);
        assert_eq!(below.baseline, 0.6);
    }

    #[test]
    fn a_line_ends_at_the_edge_and_gaps_split_it() {
        let chart = chart([LineChartSeries::new(
            "A",
            [
                (0, Some(0.)),
                (1, Some(20.)),
                (2, None),
                (3, Some(5.)),
                (4, None),
            ],
        )
        .area(true)])
        .max_y(10.);
        let line = &draw(&chart.model, NARROW, None).lines[0];
        assert_eq!(line.runs, [[(0., 1.), (0.125, 0.)]]);
        assert_eq!(line.areas, [[(0., 1.), (0.125, 0.), (0.25, 0.)]]);
        assert_eq!(line.dots, [(0.75, 0.5)]);
    }

    #[test]
    fn values_between_the_points_with_a_step() {
        let chart = chart([series("A", &[0., 10.])]).step(0.1).x_label("Travel");
        let drawing = draw(&chart.model, NARROW, Some(0.3));
        assert_eq!(drawing.positions.len(), 11);
        assert_eq!(drawing.positions[3], 0.3);
        assert_eq!((drawing.reading.index, drawing.reading.position), (3, 0.3));
        assert_eq!(read(&chart, Some(0.3)), "Travel 0.3: A 3");
        assert_eq!(read(&chart, Some(7.)), "Travel 1: A 10");
    }

    #[test]
    fn muted_lines_have_no_value() {
        let chart = chart([
            series("Quiet", &[1., 2.]).muted(true),
            series("A", &[3., 4.]),
        ]);
        assert_eq!(read(&chart, None), "1: A 4");
        let slots: Vec<_> = draw(&chart.model, NARROW, None)
            .lines
            .iter()
            .map(|line| line.slot)
            .collect();
        assert_eq!(slots, [None, Some(0)]);
    }

    #[test]
    fn times_at_the_axis_are_round_in_the_time_zone() {
        let day = draw(&hours(START, 0..=12).model, WIDE, None);
        assert_eq!(
            texts(&day.x_ticks),
            [
                "06:00", "08:00", "10:00", "12:00", "14:00", "16:00", "18:00"
            ]
        );
        let days = draw(&hours(START, 0..=48).model, NARROW, None);
        assert_eq!(texts(&days.x_ticks), ["12:00", "4 Dec", "12:00", "5 Dec"]);
        let years = chart([LineChartSeries::new(
            "A",
            [0, 24 * 500].map(|hour| ((START + hour * HOUR) as f64, 1.)),
        )])
        .x_type(LineChartXType::Time);
        assert!(texts(&draw(&years.model, WIDE, None).x_ticks).contains(&"2027"));
    }

    #[test]
    fn the_axis_follows_the_clock_when_summer_time_starts() {
        // 28 March 2026, 23:00 UTC is midnight in Berlin.
        let drawing = draw(&hours(1_774_738_800_000, [0, 12]).model, (40., 20.), None);
        let six = drawing.x_ticks.iter().find(|tick| tick.label == "06:00");
        // One hour of the night is missing, so 06:00 is five hours after midnight.
        assert!((six.unwrap().position - 5. / 12.).abs() < 1e-3);
    }

    #[test]
    fn daily_values_have_dates_without_a_time() {
        let chart = chart([LineChartSeries::new(
            "A",
            [(0, 1.), (24, 1234.5)].map(|(hour, y)| ((START + (hour - 5) * HOUR) as f64, y)),
        )])
        .x_type(LineChartXType::Time);
        assert_eq!(read(&chart, None), "Dec 4, 2026: A 1,234.5");
    }

    #[test]
    fn reference_labels_do_not_cover_each_other() {
        let chart = chart([series("A", &[1., 2., 3., 4.])]).references([
            LineChartReference::new("A long name", 1),
            LineChartReference::new("Another name", 1.1).to(2),
            LineChartReference::new("Limit 9", 9).axis(LineChartAxis::Y),
            LineChartReference::new("Outside", 40),
        ]);
        let drawing = draw(&chart.model, NARROW, None);
        let marks: Vec<_> = drawing
            .marks
            .iter()
            .map(|mark| (mark.label.as_ref(), mark.row, mark.size.is_some()))
            .collect();
        assert_eq!(
            marks,
            [
                ("A long name", 0, false),
                ("Another name", 1, true),
                ("Limit 9", 0, false)
            ]
        );
        assert_eq!(drawing.mark_rows, 2);
        assert_eq!(drawing.y_ticks.last().unwrap().label, "10");
    }

    #[test]
    fn names_at_the_lines_do_not_cover_each_other() {
        let chart = chart([
            series("Quiet", &[1., 5., 1.]).muted(true),
            series("Selected", &[1., 5., 1.]),
            series("Low", &[0., 1., 0.]).muted(true),
        ])
        .show_line_labels(true);
        let drawing = draw(&chart.model, NARROW, None);
        let names: Vec<_> = drawing
            .names
            .iter()
            .map(|name| name.label.as_ref())
            .collect();
        assert_eq!(names, ["Selected", "Low"]);
    }

    #[test]
    fn an_empty_chart_has_no_positions() {
        let drawing = draw(&chart([]).model, NARROW, None);
        assert!(drawing.positions.is_empty() && drawing.x_ticks.is_empty());
        assert_eq!(
            texts(&drawing.y_ticks),
            ["0", "0.2", "0.4", "0.6", "0.8", "1"]
        );
    }
}
