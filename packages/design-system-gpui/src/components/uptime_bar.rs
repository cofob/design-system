use gpui::{
    App, Context, ElementId, FocusHandle, InteractiveElement as _, IntoElement, KeyDownEvent,
    ParentElement as _, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, Subscription, Window, div, prelude::FluentBuilder as _, relative,
};
use std::{cell::Cell, rc::Rc};

use crate::{
    components::{
        layout::with_width,
        pointer_track::{Pointer, moved, pointer_track},
        progress::header,
        tone::Tone,
    },
    focus_ring::{focus_ring, focus_visible},
    theme::{Theme, color, length},
};

/// One period of an [`UptimeBar`], for example a day.
#[derive(Clone, Debug)]
pub struct UptimePeriod {
    label: SharedString,
    status: SharedString,
    tone: Tone,
    description: Option<SharedString>,
}

impl UptimePeriod {
    /// The label is the name of the period, for example "3 December". The summary counts equal statuses.
    pub fn new(label: impl Into<SharedString>, status: impl Into<SharedString>) -> Self {
        Self {
            label: label.into(),
            status: status.into(),
            tone: Tone::default(),
            description: None,
        }
    }

    /// The default is [`Tone::Neutral`], for a period without data.
    pub fn tone(mut self, tone: Tone) -> Self {
        self.tone = tone;
        self
    }

    /// More details, for example "14 minutes of downtime".
    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.description = Some(description.into());
        self
    }

    /// The details, for example "3 December: Degraded, 14 minutes".
    fn text(&self) -> SharedString {
        let text = format!("{}: {}", self.label, self.status);
        match &self.description {
            Some(description) => format!("{text}, {description}").into(),
            None => text.into(),
        }
    }
}

/// Counts the periods of each status, for example "Operational: 88, Degraded: 2".
fn count(periods: &[UptimePeriod]) -> SharedString {
    let mut counts: Vec<(&SharedString, usize)> = Vec::new();
    for period in periods {
        match counts
            .iter_mut()
            .find(|(status, _)| *status == &period.status)
        {
            Some((_, count)) => *count += 1,
            None => counts.push((&period.status, 1)),
        }
    }
    counts.sort_by_key(|(_, count)| std::cmp::Reverse(*count));
    let texts: Vec<String> = counts
        .into_iter()
        .map(|(status, count)| format!("{status}: {count}"))
        .collect();
    texts.join(", ").into()
}

/// The status of a service in periods. The pointer and the arrow keys read the details of a period.
#[derive(IntoElement)]
pub struct UptimeBar {
    id: ElementId,
    label: SharedString,
    periods: Vec<UptimePeriod>,
    value_label: Option<SharedString>,
    summary: Option<SharedString>,
}

impl UptimeBar {
    /// The periods go from the oldest one to the newest one.
    pub fn new(
        id: impl Into<ElementId>,
        label: impl Into<SharedString>,
        periods: impl IntoIterator<Item = UptimePeriod>,
    ) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            periods: periods.into_iter().collect(),
            value_label: None,
            summary: None,
        }
    }

    /// Text next to the label, for example "99.97%".
    pub fn value_label(mut self, label: impl Into<SharedString>) -> Self {
        self.value_label = Some(label.into());
        self
    }

    /// Text below the periods. The default counts the periods of each status.
    pub fn summary(mut self, summary: impl Into<SharedString>) -> Self {
        self.summary = Some(summary.into());
        self
    }
}

struct Reader {
    focus: FocusHandle,
    pressed: Rc<Cell<bool>>,
    hovered: Option<usize>,
    /// The period of the keyboard. Before the first use, it is the last one.
    selected: Option<usize>,
    _focus: [Subscription; 2],
}

impl Reader {
    fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        let focus = cx.focus_handle().tab_stop(true);
        Self {
            _focus: [
                cx.on_focus(&focus, window, |_, _, cx| cx.notify()),
                cx.on_blur(&focus, window, |_, _, cx| cx.notify()),
            ],
            focus,
            pressed: Rc::default(),
            hovered: None,
            selected: None,
        }
    }

    fn point(&mut self, pointer: Pointer, count: usize, cx: &mut Context<Self>) {
        let before = (self.hovered, self.selected);
        let index = |part: f32| ((part * count as f32) as usize).min(count - 1);
        match pointer {
            Pointer::Press(part) => {
                self.hovered = Some(index(part));
                self.selected = self.hovered;
            }
            Pointer::Move(part) => {
                self.hovered = Some(index(part));
                if self.pressed.get() {
                    self.selected = self.hovered;
                }
            }
            Pointer::Leave => self.hovered = None,
            Pointer::Release => {}
        }
        if before != (self.hovered, self.selected) {
            cx.notify();
        }
    }
}

const HEIGHT: f32 = 32.;

impl RenderOnce for UptimeBar {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let reader = window.use_keyed_state((self.id.clone(), "reader"), cx, Reader::new);
        let count_of = self.periods.len();
        let (focus, pressed, hovered, selected) = {
            let state = reader.read(cx);
            let last = count_of.saturating_sub(1);
            (
                state.focus.clone(),
                state.pressed.clone(),
                state.hovered.map(|index| index.min(last)),
                state.selected.unwrap_or(last).min(last),
            )
        };
        let active = hovered
            .or_else(|| focus.is_focused(window).then_some(selected))
            .filter(|_| count_of > 0);
        let ring = focus_visible(&focus, window);

        let id = ElementId::from((self.id.clone(), "track"));
        let label = self.label.clone();
        let mut width = 0.;
        let track = with_width(&id, window, cx, |known| {
            width = known;
            div().w_full().h(length(HEIGHT))
        });
        let gap = if width >= 512. { 2. } else { 1. };
        let bars = self.periods.iter().map(|period| {
            let (part, fill) = match period.tone {
                Tone::Neutral => (0.35, palette.text_subtle),
                Tone::Accent => (0.6, palette.accent),
                Tone::Info => (0.6, palette.info),
                Tone::Success => (0.6, palette.success),
                Tone::Warning => (0.8, palette.warning),
                Tone::Danger => (1., palette.danger),
            };
            (part, color(fill))
        });
        let bars: Vec<(f32, gpui::Hsla)> = bars.collect();
        // The mark is above the periods, so the neighbors do not hide it.
        let mark = active.map(|index| {
            let cell = (width + gap) / count_of as f32;
            let part = bars[index].0;
            div()
                .absolute()
                .left(length(cell * index as f32 - 3.))
                .bottom(length(-3.))
                .w(length(cell - gap + 6.))
                .h(length(HEIGHT * part + 6.))
                .border(length(2.))
                .rounded(length(2.))
                .border_color(color(palette.text_strong))
        });
        let track = track
            .id(id)
            .role(Role::Slider)
            .aria_label(label)
            .when_some(
                self.periods.get(hovered.unwrap_or(selected)),
                |this, period| this.aria_value(period.text()),
            )
            .aria_numeric_value(hovered.unwrap_or(selected) as f64)
            .aria_min_numeric_value(0.)
            .aria_max_numeric_value(count_of.saturating_sub(1) as f64)
            .track_focus(&focus)
            .on_key_down({
                let reader = reader.clone();
                move |event: &KeyDownEvent, _, cx| {
                    if event.keystroke.modifiers.modified() {
                        return;
                    }
                    if let Some(next) = moved(&event.keystroke.key, selected, count_of) {
                        cx.stop_propagation();
                        reader.update(cx, |reader, cx| {
                            reader.hovered = None;
                            reader.selected = Some(next);
                            cx.notify();
                        });
                    }
                }
            })
            .child(
                div()
                    .flex()
                    .items_end()
                    .size_full()
                    .gap(length(gap))
                    .children(bars.into_iter().map(|(part, fill)| {
                        div()
                            .flex_1()
                            .min_w_0()
                            .h(relative(part))
                            .rounded(length(1.))
                            .bg(fill)
                    })),
            )
            .children(mark)
            .child(pointer_track(pressed, {
                let reader = reader.clone();
                move |pointer, _, cx| {
                    reader.update(cx, |reader, cx| reader.point(pointer, count_of, cx));
                }
            }));

        let summary = self.summary.unwrap_or_else(|| count(&self.periods));
        let detail = active.map(|index| self.periods[index].text());
        div()
            .id(self.id)
            .flex()
            .flex_col()
            .w_full()
            .min_w_0()
            .gap(length(metrics.space_2))
            .children(header(Some(self.label), self.value_label, &theme, window))
            .when(count_of > 0, |this| {
                this.child(focus_ring(track, ring, length(metrics.radius_xs), &theme))
            })
            .child(
                // Both texts have the same place, so the height does not change.
                div()
                    .grid()
                    .text_color(color(palette.text_muted))
                    .text_size(theme.font_size(metrics.font_sm, window))
                    .child(
                        div()
                            .col_start(1)
                            .row_start(1)
                            .when(detail.is_some(), |this| this.invisible())
                            .child(summary),
                    )
                    .children(detail.map(|detail| {
                        div()
                            .col_start(1)
                            .row_start(1)
                            .child(gpui::Text::new_inaccessible(detail))
                    })),
            )
    }
}

#[cfg(test)]
mod tests {
    use super::{UptimePeriod, count};

    #[test]
    fn the_summary_starts_with_the_most_frequent_status() {
        let periods =
            ["Down", "Up", "Degraded", "Up"].map(|status| UptimePeriod::new("Day", status));
        assert_eq!(count(&periods), "Up: 2, Down: 1, Degraded: 1");
        assert_eq!(
            periods[0].clone().description("14 minutes").text(),
            "Day: Down, 14 minutes"
        );
    }
}
