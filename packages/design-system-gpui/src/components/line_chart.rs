mod drawing;
mod time_ticks;

use std::{cell::Cell, rc::Rc};

use gpui::{
    App, Bounds, Context, CursorStyle, Div, ElementId, FocusHandle, FontWeight, Hsla,
    InteractiveElement as _, IntoElement, KeyDownEvent, ParentElement as _, PathBuilder, Pixels,
    Point, RenderOnce, Rgba, Role, SharedString, StatefulInteractiveElement as _, Styled as _,
    Subscription, Window, canvas, div, fill, point, prelude::FluentBuilder as _, px, relative,
    size,
};
use jiff::{Timestamp, ZonedDateTime, tz::TimeZone};

use self::drawing::{Drawing, Mark, Model, ReadValue, Side, draw, index_at};
pub use self::time_ticks::LineChartTimeField;
use crate::{
    components::{
        layout::with_width,
        pointer_track::{Pointer, moved, pointer_track},
        sparkline::{paint_area, paint_dot, paint_line, stroke},
        tone::Tone,
    },
    focus_ring::{focus_ring, focus_visible},
    theme::{ROOT_FONT_SIZE, Theme, color, length, tabular_numbers},
    tokens::{FONT_WEIGHT_MEDIUM, FONT_WEIGHT_SEMIBOLD, Palette},
};

/// A position on the horizontal axis. A time is its number of milliseconds since 1970.
#[derive(Clone, Copy, Debug, PartialEq, PartialOrd)]
pub struct LineChartPosition(pub f64);

impl From<f64> for LineChartPosition {
    fn from(position: f64) -> Self {
        Self(position)
    }
}

impl From<i32> for LineChartPosition {
    fn from(position: i32) -> Self {
        Self(position.into())
    }
}

impl From<Timestamp> for LineChartPosition {
    fn from(time: Timestamp) -> Self {
        Self(time.as_millisecond() as f64)
    }
}

/// A value of a [`LineChartSeries`].
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct LineChartPoint {
    x: f64,
    y: Option<f64>,
}

impl LineChartPoint {
    /// `None` makes a gap.
    pub fn new(x: impl Into<LineChartPosition>, y: impl Into<Option<f64>>) -> Self {
        Self {
            x: x.into().0,
            y: y.into().filter(|y| y.is_finite()),
        }
    }
}

impl<X: Into<LineChartPosition>, Y: Into<Option<f64>>> From<(X, Y)> for LineChartPoint {
    fn from((x, y): (X, Y)) -> Self {
        Self::new(x, y)
    }
}

/// A line of a [`LineChart`].
#[derive(Clone, Debug)]
pub struct LineChartSeries {
    label: SharedString,
    points: Vec<LineChartPoint>,
    tone: Option<Tone>,
    area: bool,
    muted: bool,
}

impl LineChartSeries {
    /// The points go from the smallest position to the largest.
    pub fn new(
        label: impl Into<SharedString>,
        points: impl IntoIterator<Item = impl Into<LineChartPoint>>,
    ) -> Self {
        Self {
            label: label.into(),
            points: points.into_iter().map(Into::into).collect(),
            tone: None,
            area: false,
            muted: false,
        }
    }

    /// Replaces the color that the order of the series gives.
    pub fn tone(mut self, tone: Tone) -> Self {
        self.tone = Some(tone);
        self
    }

    /// Fills the space between the line and zero.
    pub fn area(mut self, area: bool) -> Self {
        self.area = area;
        self
    }

    /// Draws a quiet line for comparison, without a value at the cursor.
    pub fn muted(mut self, muted: bool) -> Self {
        self.muted = muted;
        self
    }
}

/// An axis of a [`LineChart`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum LineChartAxis {
    #[default]
    X,
    Y,
}

/// A line or a band behind the series.
#[derive(Clone, Debug)]
pub struct LineChartReference {
    label: SharedString,
    from: f64,
    to: Option<f64>,
    axis: LineChartAxis,
}

impl LineChartReference {
    pub fn new(label: impl Into<SharedString>, from: impl Into<LineChartPosition>) -> Self {
        Self {
            label: label.into(),
            from: from.into().0,
            to: None,
            axis: LineChartAxis::default(),
        }
    }

    /// The end of a band. Without it, the reference is a line.
    pub fn to(mut self, to: impl Into<LineChartPosition>) -> Self {
        self.to = Some(to.into().0);
        self
    }

    /// The axis that the numbers are on. The default is [`LineChartAxis::X`].
    pub fn axis(mut self, axis: LineChartAxis) -> Self {
        self.axis = axis;
        self
    }
}

/// What the positions of a [`LineChart`] are.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum LineChartXType {
    #[default]
    Number,
    Time,
}

/// How the pointer moves the cursor of a [`LineChart`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum LineChartCursorMode {
    /// The cursor follows the pointer and goes away with it.
    #[default]
    Hover,
    /// A press moves the cursor, and it stays.
    Press,
}

type CursorHandler = Rc<dyn Fn(Option<f64>, &mut Window, &mut App)>;

/// Lines over a numeric or a time axis. The pointer and the arrow keys read the values.
#[derive(IntoElement)]
pub struct LineChart {
    id: ElementId,
    label: SharedString,
    label_hidden: bool,
    y_label: Option<SharedString>,
    height: Option<f32>,
    axis_width: f32,
    cursor: Option<Option<f64>>,
    cursor_mode: LineChartCursorMode,
    on_cursor_change: Option<CursorHandler>,
    model: Model,
}

impl LineChart {
    pub fn new(
        id: impl Into<ElementId>,
        label: impl Into<SharedString>,
        series: impl IntoIterator<Item = LineChartSeries>,
    ) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            label_hidden: false,
            y_label: None,
            height: None,
            axis_width: 0.,
            cursor: None,
            cursor_mode: LineChartCursorMode::default(),
            on_cursor_change: None,
            model: Model {
                series: series.into_iter().collect(),
                references: Vec::new(),
                x_type: LineChartXType::default(),
                format_x: None,
                format_y: None,
                format_tick: None,
                x_label: None,
                min_y: None,
                max_y: None,
                step: None,
                show_line_labels: false,
                empty_label: "No data".into(),
                time_zone: TimeZone::UTC,
            },
        }
    }

    /// Only screen readers get the label.
    pub fn label_hidden(mut self, label_hidden: bool) -> Self {
        self.label_hidden = label_hidden;
        self
    }

    pub fn x_type(mut self, x_type: LineChartXType) -> Self {
        self.model.x_type = x_type;
        self
    }

    /// The name of the horizontal axis. It is also before the position at the cursor.
    pub fn x_label(mut self, label: impl Into<SharedString>) -> Self {
        self.model.x_label = Some(label.into());
        self
    }

    /// The name of the vertical axis.
    pub fn y_label(mut self, label: impl Into<SharedString>) -> Self {
        self.y_label = Some(label.into());
        self
    }

    /// The text of the position at the cursor. On a numeric axis, it is also the text at the axis.
    pub fn format_x(mut self, format: impl Fn(f64) -> String + 'static) -> Self {
        self.model.format_x = Some(Box::new(format));
        self
    }

    pub fn format_y(mut self, format: impl Fn(f64) -> String + 'static) -> Self {
        self.model.format_y = Some(Box::new(format));
        self
    }

    /// The text of a time at the axis. The default is English, with a clock of 12 hours.
    pub fn format_tick(
        mut self,
        format: impl Fn(&ZonedDateTime, LineChartTimeField) -> String + 'static,
    ) -> Self {
        self.model.format_tick = Some(Box::new(format));
        self
    }

    /// The time zone of a time axis. The default is UTC.
    pub fn time_zone(mut self, time_zone: TimeZone) -> Self {
        self.model.time_zone = time_zone;
        self
    }

    /// The value at the bottom. The default is zero or a round number below the smallest value.
    pub fn min_y(mut self, min: f64) -> Self {
        self.model.min_y = Some(min);
        self
    }

    /// The value at the top. The default is a round number above the largest value.
    pub fn max_y(mut self, max: f64) -> Self {
        self.model.max_y = Some(max);
        self
    }

    /// Lines and bands behind the series.
    pub fn references(mut self, references: impl IntoIterator<Item = LineChartReference>) -> Self {
        self.model.references = references.into_iter().collect();
        self
    }

    /// The distance between two positions of the cursor. The default are the positions of the points.
    pub fn step(mut self, step: f64) -> Self {
        self.model.step = Some(step);
        self
    }

    /// Shows the names at the lines, where there is space.
    pub fn show_line_labels(mut self, show_line_labels: bool) -> Self {
        self.model.show_line_labels = show_line_labels;
        self
    }

    /// The text for a gap and for a chart without points. The default is "No data".
    pub fn empty_label(mut self, label: impl Into<SharedString>) -> Self {
        self.model.empty_label = label.into();
        self
    }

    /// Sets the position of the cursor from outside. Update it in [`LineChart::on_cursor_change`].
    pub fn cursor(mut self, cursor: impl Into<Option<f64>>) -> Self {
        self.cursor = Some(cursor.into());
        self
    }

    pub fn cursor_mode(mut self, mode: LineChartCursorMode) -> Self {
        self.cursor_mode = mode;
        self
    }

    /// Receives the position of the cursor, or `None` when it goes away. A time is in milliseconds since 1970.
    pub fn on_cursor_change(
        mut self,
        handler: impl Fn(Option<f64>, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_cursor_change = Some(Rc::new(handler));
        self
    }

    /// The height of the plot in pixels at a zoom of 1. The default is 256 and follows the density.
    pub fn height(mut self, height: f32) -> Self {
        self.height = Some(height);
        self
    }

    /// The smallest width of the vertical axis. Charts below each other with the same width have aligned plots.
    pub fn axis_width(mut self, width: f32) -> Self {
        self.axis_width = width;
        self
    }
}

struct Reader {
    focus: FocusHandle,
    pressed: Rc<Cell<bool>>,
    /// The cursor, when the application does not set it.
    cursor: Option<f64>,
    hovered: Option<usize>,
    selected: Option<usize>,
    last: Option<f64>,
    /// These are from the last render.
    index: usize,
    positions: Vec<f64>,
    mode: LineChartCursorMode,
    controlled: bool,
    on_change: Option<CursorHandler>,
    _focus: [Subscription; 2],
}

impl Reader {
    fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        let focus = cx.focus_handle().tab_stop(true);
        let focused = cx.on_focus(&focus, window, |reader, window, cx| {
            if reader.mode == LineChartCursorMode::Hover && !reader.pressed.get() {
                reader.selected = Some(reader.index);
                reader.report(window, cx);
            }
        });
        let blurred = cx.on_blur(&focus, window, |reader, window, cx| {
            reader.selected = None;
            if reader.mode == LineChartCursorMode::Hover {
                reader.report(window, cx);
            }
        });
        Self {
            focus,
            pressed: Rc::default(),
            cursor: None,
            hovered: None,
            selected: None,
            last: None,
            index: 0,
            positions: Vec::new(),
            mode: LineChartCursorMode::default(),
            controlled: false,
            on_change: None,
            _focus: [focused, blurred],
        }
    }

    fn report(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        let press = self.mode == LineChartCursorMode::Press;
        let index = if press {
            self.selected
        } else {
            self.hovered.or(self.selected)
        };
        let x = index.and_then(|index| self.positions.get(index).copied());
        if (press && x.is_none()) || (!press && x == self.last) {
            return;
        }
        self.last = x;
        if !self.controlled {
            self.cursor = x;
        }
        cx.notify();
        if let Some(on_change) = self.on_change.clone() {
            on_change(x, window, cx);
        }
    }

    fn point(&mut self, pointer: Pointer, window: &mut Window, cx: &mut Context<Self>) {
        match pointer {
            Pointer::Press(part) => {
                self.hovered = index_at(&self.positions, part);
                self.selected = self.hovered;
                self.report(window, cx);
            }
            Pointer::Move(part) => {
                let pressed = self.pressed.get();
                let index = index_at(&self.positions, part);
                if index == self.hovered || (!pressed && self.mode == LineChartCursorMode::Press) {
                    return;
                }
                self.hovered = index;
                if pressed {
                    self.selected = index;
                }
                self.report(window, cx);
            }
            Pointer::Leave => {
                if self.mode == LineChartCursorMode::Hover && self.hovered.take().is_some() {
                    self.report(window, cx);
                }
            }
            Pointer::Release => {}
        }
    }
}

type Paint = Box<dyn Fn(Bounds<Pixels>, &mut Window)>;

/// The color of a line.
fn line_color(tone: Option<Tone>, slot: Option<usize>, palette: &Palette) -> Hsla {
    match (tone, slot) {
        (Some(Tone::Neutral), _) | (None, None) => color(palette.text_subtle),
        (Some(tone), _) => tone.colors(palette).text,
        (None, Some(slot)) => color(
            [
                palette.accent,
                palette.series_2,
                palette.series_3,
                palette.series_4,
            ][slot % 4],
        ),
    }
}

/// The dash of a line. Colors repeat after four lines, and the dashes then have another order.
fn dash(slot: Option<usize>) -> &'static [f32] {
    match slot {
        Some(1 | 6) => &[7., 3.],
        Some(2 | 4) => &[2., 3.],
        Some(3 | 5) => &[9., 3., 2., 3.],
        _ => &[],
    }
}

/// A line with the dash. The unit is a pixel at a zoom of 1.
fn line_path(width: f32, dash: &[f32], unit: Pixels) -> PathBuilder {
    if dash.is_empty() {
        return stroke(unit * width);
    }
    let dash: Vec<Pixels> = dash.iter().map(|length| unit * *length).collect();
    PathBuilder::stroke(unit * width).dash_array(&dash)
}

/// The part of the legend for one line.
fn legend_item(value: &ReadValue, letters: usize, letter: f32, theme: &Theme) -> Div {
    let line = line_color(value.tone, value.slot, theme.palette);
    let dash = dash(value.slot);
    div()
        .flex()
        .items_center()
        .min_w_0()
        .gap(length(theme.metrics.space_2))
        .child(
            canvas(
                |_, _, _| {},
                move |bounds, (), window, _| {
                    let unit = window.rem_size() / ROOT_FONT_SIZE;
                    let y = bounds.center().y;
                    let points = [bounds.left() + unit, bounds.right() - unit].map(|x| point(x, y));
                    let path = PathBuilder::stroke(unit * 2.);
                    let dash: Vec<Pixels> = dash.iter().map(|length| unit * *length).collect();
                    let path = if dash.is_empty() {
                        path
                    } else {
                        path.dash_array(&dash)
                    };
                    paint_line(&points, path, line, window);
                },
            )
            .flex_none()
            .w(length(24.))
            .h(length(8.)),
        )
        .child(div().min_w_0().child(value.label.clone()))
        .child(
            div()
                .min_w(length(letters as f32 * letter))
                .text_color(color(theme.palette.text_strong))
                .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                .child(value.text.clone()),
        )
}

/// A text at a point. The box has no width, so the text can stand on each side of the point.
fn text_at(x: f32, side: Side, text: impl IntoElement) -> Div {
    div()
        .absolute()
        .left(relative(x))
        .w(px(0.))
        .flex()
        .map(|this| match side {
            Side::Start => this.justify_start(),
            Side::Center => this.justify_center(),
            Side::End => this.justify_end(),
        })
        .child(div().flex_none().whitespace_nowrap().child(text))
}

/// A text that stays readable over the lines.
fn text_over_lines(text: SharedString, hidden: bool, theme: &Theme) -> Div {
    let edge = Hsla::from(Rgba {
        a: 0.8,
        ..Rgba::from(color(theme.palette.canvas))
    });
    let copies = [(-1., 0.), (1., 0.), (0., -1.), (0., 1.)].map(|(x, y)| {
        div()
            .absolute()
            .left(length(x))
            .top(length(y))
            .text_color(edge)
            .child(gpui::Text::new_inaccessible(text.clone()))
    });
    div().relative().children(copies).child(if hidden {
        gpui::Text::new_inaccessible(text).into_any_element()
    } else {
        div().child(text).into_any_element()
    })
}

/// Paints everything behind the cursor.
fn paint(drawing: &Drawing, bounds: Bounds<Pixels>, palette: &Palette, window: &mut Window) {
    let unit = window.rem_size() / ROOT_FONT_SIZE;
    let at = |(x, y): (f32, f32)| -> Point<Pixels> {
        point(
            bounds.left() + bounds.size.width * x,
            bounds.top() + bounds.size.height * y,
        )
    };
    for tick in &drawing.y_ticks {
        let line = Bounds::new(at((0., tick.position)), size(bounds.size.width, unit));
        window.paint_quad(fill(line, color(palette.border)));
    }
    let mark_color = color(palette.text_subtle);
    for mark in &drawing.marks {
        let horizontal = mark.axis == LineChartAxis::X;
        let place = |along: f32, across: f32| {
            at(if horizontal {
                (along, across)
            } else {
                (across, along)
            })
        };
        if let Some(size) = mark.size {
            let band =
                Bounds::from_corners(place(mark.position, 0.), place(mark.position + size, 1.));
            window.paint_quad(fill(band, mark_color.opacity(0.12)));
        } else {
            let path = PathBuilder::stroke(unit * 1.5).dash_array(&[unit * 3., unit * 2.]);
            let ends = [place(mark.position, 0.), place(mark.position, 1.)];
            paint_line(&ends, path, mark_color, window);
        }
    }
    for line in &drawing.lines {
        let paint = line_color(line.tone, line.slot, palette);
        let points =
            |run: &Vec<(f32, f32)>| -> Vec<_> { run.iter().map(|part| at(*part)).collect() };
        for area in &line.areas {
            let baseline = at((0., drawing.baseline)).y;
            paint_area(&points(area), baseline, paint.opacity(0.12), window);
        }
        let width = if line.slot.is_none() { 1. } else { 2. };
        for run in &line.runs {
            paint_line(
                &points(run),
                line_path(width, dash(line.slot), unit),
                paint,
                window,
            );
        }
        for dot in &line.dots {
            paint_dot(at(*dot), unit * 5., paint, window);
        }
    }
}

/// Paints the cursor and the values at it.
fn paint_cursor(
    reading: &drawing::Reading,
    bounds: Bounds<Pixels>,
    palette: &Palette,
    window: &mut Window,
) {
    let unit = window.rem_size() / ROOT_FONT_SIZE;
    let x = bounds.left() + bounds.size.width * reading.position;
    if reading.active {
        let line = Bounds::new(
            point(x - unit / 2., bounds.top()),
            size(unit, bounds.size.height),
        );
        window.paint_quad(fill(line, color(palette.text_strong)));
    }
    for value in &reading.values {
        if let Some(y) = value.position {
            let center = point(x, bounds.top() + bounds.size.height * y);
            paint_dot(center, unit * 12., color(palette.canvas), window);
            let marker = line_color(value.tone, value.slot, palette);
            paint_dot(center, unit * 8., marker, window);
        }
    }
}

/// The names of the lines and of the marks on the vertical axis.
fn labels(drawing: &Drawing, line_height: f32, theme: &Theme) -> Vec<Div> {
    let names = drawing.names.iter().map(|name| {
        let text = text_over_lines(name.label.clone(), true, theme)
            .font_weight(FontWeight(FONT_WEIGHT_MEDIUM))
            .text_color(color(if name.muted {
                theme.palette.text_muted
            } else {
                theme.palette.text_strong
            }));
        text_at(name.x, Side::Center, text)
            .top(relative(name.y))
            .when(!name.below, |this| this.mt(length(-line_height)))
    });
    let marks = drawing
        .marks
        .iter()
        .filter(|mark| mark.axis == LineChartAxis::Y);
    let marks = marks.map(|mark| {
        let text =
            text_over_lines(mark.label.clone(), false, theme).text_color(color(theme.palette.text));
        text_at(1., Side::End, text)
            .top(relative(mark.position))
            .when(!mark.below, |this| this.mt(length(-line_height)))
    });
    names.chain(marks).collect()
}

fn mark_labels(marks: &[Mark], rows: usize, line_height: f32, theme: &Theme) -> Div {
    let marks = marks.iter().filter(|mark| mark.axis == LineChartAxis::X);
    div()
        .relative()
        .h(length(rows as f32 * line_height))
        .text_color(color(theme.palette.text))
        .children(marks.map(|mark| {
            text_at(mark.position, mark.side, mark.label.clone())
                .top(length(mark.row as f32 * line_height))
        }))
}

impl RenderOnce for LineChart {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let rem = window.rem_size();
        let pixels = |size: gpui::Rems| size.to_pixels(rem) / rem * ROOT_FONT_SIZE;
        let small = theme.font_size(metrics.font_xs, window);
        let letter = pixels(small);
        let line_height = letter * 1.5;
        let space = letter * 0.75;
        let height = self.height.unwrap_or(256. * metrics.density_scale);

        let mut width = 0.;
        let root = with_width(&self.id, window, cx, |known| {
            width = known;
            div()
        });
        let reader = window.use_keyed_state((self.id.clone(), "reader"), cx, Reader::new);
        let cursor = self.cursor.unwrap_or_else(|| reader.read(cx).cursor);

        // The vertical axis is as wide as its longest text, and the plot gets the other space.
        let model = self.model;
        let measure = |text: &SharedString, window: &Window| {
            let mut style = window.text_style();
            style.font_features = tabular_numbers();
            let run = style.to_run(text.len());
            let line =
                window
                    .text_system()
                    .shape_line(text.clone(), small.to_pixels(rem), &[run], None);
            line.width / rem * ROOT_FONT_SIZE
        };
        let ems = |axis: f32| {
            (
                f64::from((width - axis) / letter),
                f64::from(height / letter),
            )
        };
        let drawing = draw(&model, ems(0.), cursor);
        let ticks = drawing.y_ticks.iter();
        let axis = ticks
            .map(|tick| measure(&tick.label, window) + metrics.space_2)
            .fold(self.axis_width, f32::max)
            .ceil();
        let drawing = Rc::new(draw(&model, ems(axis), cursor));
        let count = drawing.positions.len();
        let (focus, pressed) = reader.update(cx, |reader, _| {
            reader.index = drawing.reading.index;
            reader.positions.clone_from(&drawing.positions);
            reader.mode = self.cursor_mode;
            reader.controlled = self.cursor.is_some();
            reader.on_change = self.on_cursor_change;
            (reader.focus.clone(), reader.pressed.clone())
        });
        let ring = focus_visible(&focus, window);

        let layer = |paint: Paint| {
            canvas(
                |_, _, _| {},
                move |bounds, (), window, _| paint(bounds, window),
            )
            .absolute()
            .top_0()
            .left_0()
            .size_full()
        };
        let plot = div()
            .id((self.id.clone(), "plot"))
            .relative()
            .flex_1()
            .min_w_0()
            .h(length(height))
            .child(layer(Box::new({
                let drawing = drawing.clone();
                move |bounds, window| paint(&drawing, bounds, palette, window)
            })))
            .children(labels(&drawing, line_height, &theme));
        let plot = if count == 0 {
            plot.flex()
                .items_center()
                .justify_center()
                .text_size(theme.font_size(metrics.font_sm, window))
                .child(model.empty_label.clone())
        } else {
            plot.role(Role::Slider)
                .aria_label(self.label.clone())
                .aria_value(drawing.reading.value_text.clone())
                .aria_numeric_value(drawing.reading.index as f64)
                .aria_min_numeric_value(0.)
                .aria_max_numeric_value((count - 1) as f64)
                .track_focus(&focus)
                .cursor(CursorStyle::Crosshair)
                .on_key_down({
                    let reader = reader.clone();
                    move |event: &KeyDownEvent, window, cx| {
                        if event.keystroke.modifiers.modified() {
                            return;
                        }
                        reader.update(cx, |reader, cx| {
                            if let Some(next) = moved(&event.keystroke.key, reader.index, count) {
                                cx.stop_propagation();
                                reader.hovered = None;
                                reader.selected = Some(next);
                                reader.report(window, cx);
                            }
                        });
                    }
                })
                .child(layer(Box::new({
                    let drawing = drawing.clone();
                    move |bounds, window| paint_cursor(&drawing.reading, bounds, palette, window)
                })))
                .child(pointer_track(pressed, move |pointer, window, cx| {
                    reader.update(cx, |reader, cx| reader.point(pointer, window, cx));
                }))
        };

        let label = (!self.label_hidden).then(|| {
            div()
                .min_w_0()
                .text_size(theme.font_size(metrics.font_md, window))
                .text_color(color(palette.text_strong))
                .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                .child(self.label)
        });
        let position = div().ml_auto().child(drawing.reading.text.clone());
        let row = || div().flex().flex_wrap().items_baseline();
        // The width of a digit is about 0.6 of the font size.
        let digit = pixels(theme.font_size(metrics.font_sm, window)) * 0.6;
        let legend = (count > 0).then(|| {
            let items = drawing.reading.values.iter().zip(&drawing.value_widths);
            row()
                .gap_x(length(metrics.space_5))
                .gap_y(length(metrics.space_1))
                .children(items.map(|(value, letters)| legend_item(value, *letters, digit, &theme)))
        });
        let header = row().gap_x(length(metrics.space_4));
        let header = match label {
            Some(label) => vec![header.child(label).child(position)]
                .into_iter()
                .chain(legend)
                .collect(),
            None => vec![header.items_center().children(legend).child(position)],
        };

        let axis_text = |text: &SharedString| gpui::Text::new_inaccessible(text.clone());
        let y_axis =
            div()
                .relative()
                .flex_none()
                .w(length(axis))
                .children(drawing.y_ticks.iter().map(|tick| {
                    div()
                        .absolute()
                        .right(length(metrics.space_2))
                        .top(relative(tick.position))
                        .mt(length(-line_height / 2.))
                        .whitespace_nowrap()
                        .child(axis_text(&tick.label))
                }));
        let x_axis = div()
            .relative()
            .ml(length(axis))
            .h(length(line_height))
            .children(
                drawing
                    .x_ticks
                    .iter()
                    .map(|tick| text_at(tick.position, tick.side, axis_text(&tick.label))),
            );
        let body = div()
            .flex()
            .flex_col()
            .text_size(small)
            .line_height(length(line_height))
            .children(self.y_label)
            .when(drawing.mark_rows > 0, |this| {
                let labels = mark_labels(&drawing.marks, drawing.mark_rows, line_height, &theme);
                this.child(labels.ml(length(axis)))
            })
            .child(
                div()
                    .flex()
                    .my(length(space))
                    .child(y_axis)
                    .child(focus_ring(plot, ring, length(1.), &theme)),
            )
            .child(x_axis)
            .children(model.x_label.map(|label| div().text_right().child(label)));
        root.id(self.id)
            .flex()
            .flex_col()
            .w_full()
            .min_w_0()
            .gap(length(metrics.space_2))
            .text_color(color(palette.text_muted))
            .text_size(theme.font_size(metrics.font_sm, window))
            .line_height(relative(metrics.line_height_normal))
            .font_features(tabular_numbers())
            .children(header)
            .child(body)
    }
}
