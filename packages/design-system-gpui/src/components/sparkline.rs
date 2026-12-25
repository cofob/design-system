use gpui::{
    App, Bounds, ElementId, Hsla, InteractiveElement as _, IntoElement, LineCap, LineJoin,
    ParentElement as _, PathBuilder, PathStyle, Pixels, Point, RenderOnce, Role, SharedString,
    StatefulInteractiveElement as _, StrokeOptions, Styled as _, Window, canvas, div, fill, point,
    size,
};

use crate::{
    components::tone::Tone,
    theme::{Theme, color, length},
};

/// A small line without axes, for example in a table.
#[derive(IntoElement)]
pub struct Sparkline {
    id: ElementId,
    values: Vec<Option<f64>>,
    label: SharedString,
    tone: Tone,
    area: bool,
    min: Option<f64>,
    max: Option<f64>,
}

impl Sparkline {
    /// The label describes the change for screen readers. A value of `None` makes a gap.
    #[track_caller]
    pub fn new(
        values: impl IntoIterator<Item = impl Into<Option<f64>>>,
        label: impl Into<SharedString>,
    ) -> Self {
        Self {
            id: ElementId::CodeLocation(*std::panic::Location::caller()),
            values: values.into_iter().map(Into::into).collect(),
            label: label.into(),
            tone: Tone::Accent,
            area: false,
            min: None,
            max: None,
        }
    }

    /// The default is the place in the source code. Set it for lines that you make in a loop.
    pub fn id(mut self, id: impl Into<ElementId>) -> Self {
        self.id = id.into();
        self
    }

    /// The default is [`Tone::Accent`].
    pub fn tone(mut self, tone: Tone) -> Self {
        self.tone = tone;
        self
    }

    /// Fills the space under the line.
    pub fn area(mut self, area: bool) -> Self {
        self.area = area;
        self
    }

    /// The value at the bottom edge. The default is the smallest value.
    pub fn min(mut self, min: f64) -> Self {
        self.min = Some(min);
        self
    }

    /// The value at the top edge. The default is the largest value.
    pub fn max(mut self, max: f64) -> Self {
        self.max = Some(max);
        self
    }
}

/// Points next to each other with values. The places are parts of the width and of the height from the top.
fn runs(values: &[Option<f64>], min: Option<f64>, max: Option<f64>) -> Vec<Vec<(f32, f32)>> {
    let finite = |value: &Option<f64>| value.filter(|value| value.is_finite());
    let known = || values.iter().filter_map(finite);
    let min = min.unwrap_or_else(|| known().fold(f64::INFINITY, f64::min));
    let max = max.unwrap_or_else(|| known().fold(f64::NEG_INFINITY, f64::max));
    let place = |index: usize, value: f64| {
        let x = if values.len() > 1 {
            index as f32 / (values.len() - 1) as f32
        } else {
            0.5
        };
        let part = if max > min {
            ((value - min) / (max - min)).clamp(0., 1.)
        } else {
            0.5
        };
        (x, 1. - part as f32)
    };
    let mut runs = vec![Vec::new()];
    for (index, value) in values.iter().enumerate() {
        match finite(value) {
            Some(value) => runs.last_mut().expect("one run").push(place(index, value)),
            None => runs.push(Vec::new()),
        }
    }
    runs.retain(|run| !run.is_empty());
    runs
}

/// A line with round corners and ends.
pub(crate) fn stroke(width: Pixels) -> PathBuilder {
    PathBuilder::default().with_style(PathStyle::Stroke(StrokeOptions {
        line_width: width.into(),
        line_cap: LineCap::Round,
        line_join: LineJoin::Round,
        ..StrokeOptions::default()
    }))
}

/// A line through the points.
pub(crate) fn paint_line(
    points: &[Point<Pixels>],
    mut path: PathBuilder,
    color: Hsla,
    window: &mut Window,
) {
    path.move_to(points[0]);
    for point in &points[1..] {
        path.line_to(*point);
    }
    if let Ok(path) = path.build() {
        window.paint_path(path, color);
    }
}

/// The space between the points and a height.
pub(crate) fn paint_area(points: &[Point<Pixels>], y: Pixels, color: Hsla, window: &mut Window) {
    let mut path = PathBuilder::fill();
    path.move_to(point(points[0].x, y));
    for point in points {
        path.line_to(*point);
    }
    path.line_to(point(points[points.len() - 1].x, y));
    path.close();
    if let Ok(path) = path.build() {
        window.paint_path(path, color);
    }
}

/// A round dot for a value without a neighbor.
pub(crate) fn paint_dot(center: Point<Pixels>, side: Pixels, color: Hsla, window: &mut Window) {
    let bounds = Bounds::centered_at(center, size(side, side));
    window.paint_quad(fill(bounds, color).corner_radii(side / 2.));
}

impl RenderOnce for Sparkline {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let line = match self.tone {
            Tone::Neutral => color(theme.palette.text_subtle),
            tone => tone.colors(theme.palette).text,
        };
        let unit = window.rem_size() / 16.;
        let runs = runs(&self.values, self.min, self.max);
        div()
            .id(self.id)
            .role(Role::Image)
            .aria_label(self.label)
            .w_full()
            .h(length(32.))
            .child(
                canvas(
                    |_, _, _| {},
                    move |bounds, (), window, _| {
                        // Room for half of the line width.
                        let space = unit * 2.;
                        for run in &runs {
                            let points: Vec<_> = run
                                .iter()
                                .map(|(x, y)| {
                                    point(
                                        bounds.left() + bounds.size.width * *x,
                                        bounds.top()
                                            + space
                                            + (bounds.size.height - space * 2.) * *y,
                                    )
                                })
                                .collect();
                            if points.len() == 1 {
                                paint_dot(points[0], unit * 5., line, window);
                                continue;
                            }
                            if self.area {
                                paint_area(&points, bounds.bottom(), line.opacity(0.16), window);
                            }
                            paint_line(&points, stroke(unit * 2.), line, window);
                        }
                    },
                )
                .size_full(),
            )
    }
}

#[cfg(test)]
mod tests {
    use super::runs;

    #[test]
    fn values_fill_the_range_and_gaps_split_the_line() {
        let values = [Some(1.), Some(3.), None, Some(2.), Some(f64::NAN)];
        assert_eq!(
            runs(&values, None, None),
            [vec![(0., 1.), (0.25, 0.)], vec![(0.75, 0.5)]]
        );
        assert_eq!(
            runs(&[Some(4.), Some(4.)], None, None),
            [[(0., 0.5), (1., 0.5)]]
        );
        assert_eq!(runs(&[Some(9.)], Some(0.), Some(5.)), [[(0.5, 0.)]]);
        assert!(runs(&[None, None], None, None).is_empty());
    }
}
