use std::rc::Rc;

use gpui::{
    AnyElement, App, ElementId, HighlightStyle, InteractiveElement as _, IntoElement, Length,
    ParentElement as _, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, StyledText, Window, accesskit::Live, div, prelude::FluentBuilder as _, px,
    relative,
};
use gpui_kit::base;
use jiff::{Timestamp, tz::TimeZone};

use crate::{
    components::{
        highlight::matches,
        rows_area::{RowsArea, is_lazy, rows_area},
        scroll_area::{inner_ring, keyboard_scroll},
    },
    scope,
    theme::{Theme, color, length},
};

/// The color of a line in a [`Log`].
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum LogTone {
    Muted,
    Warning,
    Danger,
}

/// One entry of a [`Log`]. The text can have several lines.
#[derive(Clone, Debug)]
pub struct LogLine {
    id: u64,
    text: SharedString,
    time: Option<Timestamp>,
    level: Option<SharedString>,
    tone: Option<LogTone>,
}

impl LogLine {
    /// The identifier stays the same while other lines come and go.
    pub fn new(id: u64, text: impl Into<SharedString>) -> Self {
        Self {
            id,
            text: text.into(),
            time: None,
            level: None,
            tone: None,
        }
    }

    pub fn time(mut self, time: Timestamp) -> Self {
        self.time = Some(time);
        self
    }

    /// The level to show, such as `info`.
    pub fn level(mut self, level: impl Into<SharedString>) -> Self {
        self.level = Some(level.into());
        self
    }

    /// The default follows common names of the level: debug, warn, error.
    pub fn tone(mut self, tone: LogTone) -> Self {
        self.tone = Some(tone);
        self
    }

    fn shown_tone(&self) -> Option<LogTone> {
        self.tone
            .or_else(|| match self.level.as_ref()?.to_lowercase().as_str() {
                "trace" | "debug" => Some(LogTone::Muted),
                "warn" | "warning" => Some(LogTone::Warning),
                "error" | "fatal" | "critical" => Some(LogTone::Danger),
                _ => None,
            })
    }
}

/// Lines of text that follow the end while the reader is there. With many lines, only the visible ones render.
#[derive(IntoElement)]
pub struct Log {
    id: ElementId,
    label: SharedString,
    lines: Rc<[LogLine]>,
    query: SharedString,
    announce: bool,
    time_zone: TimeZone,
    max_height: Option<Length>,
}

impl Log {
    /// The label is the name of the log for screen readers.
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            lines: Rc::default(),
            query: SharedString::default(),
            announce: false,
            time_zone: TimeZone::UTC,
            max_height: None,
        }
    }

    /// Keep many lines in an `Rc`, so that a new frame does not copy them.
    pub fn lines(mut self, lines: impl Into<Rc<[LogLine]>>) -> Self {
        self.lines = lines.into();
        self
    }

    /// Marks this text in the lines.
    pub fn query(mut self, query: impl Into<SharedString>) -> Self {
        self.query = query.into();
        self
    }

    /// Lets screen readers read new lines. Use it if only a few lines arrive, such as the output of a command.
    pub fn announce(mut self, announce: bool) -> Self {
        self.announce = announce;
        self
    }

    /// The time zone of the times. The default is UTC.
    pub fn time_zone(mut self, time_zone: TimeZone) -> Self {
        self.time_zone = time_zone;
        self
    }

    /// The default is 512 pixels, and the height of the panel in a [`crate::Panel`] without padding.
    pub fn max_height(mut self, height: impl Into<Length>) -> Self {
        self.max_height = Some(height.into());
        self
    }
}

/// What a log remembers between frames.
#[derive(Default)]
struct Shown {
    lines: Rc<[LogLine]>,
    /// The reader has scrolled away from the end.
    away: bool,
}

impl RenderOnce for Log {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let font = base::Theme::global(cx).tokens.typography.mono.clone();
        let framed = !scope::values().panel_body;
        let max_height = self.max_height.unwrap_or(if framed {
            length(512.).into()
        } else {
            relative(1.).into()
        });
        let count = self.lines.len();
        let lazy = is_lazy(count, Some(max_height));

        let rows = RowsArea::state(&self.id, window, cx);
        let shown = window.use_keyed_state((self.id.clone(), "log"), cx, |_, _| Shown::default());
        let scroller = rows.read(cx).scroller(lazy);
        shown.update(cx, |shown, cx| {
            // The old lines go away at the start.
            let removed = match (shown.lines.first(), self.lines.first()) {
                (Some(old), Some(new)) if old.id != new.id => {
                    shown.lines.iter().position(|line| line.id == new.id)
                }
                _ => None,
            };
            let rows = rows.read(cx);
            if let Some(removed) = removed {
                rows.list.splice(0..removed.min(rows.list.item_count()), 0);
            }
            shown.away = !shown.lines.is_empty() && !scroller.is_at_end();
            shown.lines = self.lines.clone();
        });
        let follow = !shown.read(cx).away;

        let lines = self.lines;
        let zone = self.time_zone;
        let query: SharedString = self.query.trim().to_string().into();
        let size = theme.font_size(metrics.font_sm, window);
        // The width of a letter in the mono font.
        let letter = size * 0.6;
        let render = Rc::new(
            move |index: usize, _: &mut Window, _: &mut App| -> AnyElement {
                let line = &lines[index];
                let tone = line.shown_tone();
                let strong = match tone {
                    Some(LogTone::Warning) => Some(color(palette.warning)),
                    Some(LogTone::Danger) => Some(color(palette.danger)),
                    _ => None,
                };
                let time = line.time.map(|time| {
                    time.to_zoned_datetime(zone.clone())
                        .strftime("%H:%M:%S")
                        .to_string()
                });
                let mark = HighlightStyle {
                    color: Some(color(palette.marker_contrast)),
                    background_color: Some(color(palette.marker)),
                    ..Default::default()
                };
                let marks: Vec<_> = matches(&line.text, &query, false)
                    .into_iter()
                    .map(|range| (range, mark))
                    .collect();
                let name: String = [time.as_deref(), line.level.as_deref(), Some(&*line.text)]
                    .into_iter()
                    .flatten()
                    .collect::<Vec<_>>()
                    .join(" ");
                let has_level = line.level.is_some();
                div()
                    .id(("line", index))
                    .role(Role::ListItem)
                    .aria_label(name)
                    .flex()
                    .px(length(metrics.space_3))
                    .gap(letter * 2.)
                    .when(tone == Some(LogTone::Muted), |this| {
                        this.text_color(color(palette.text_muted))
                    })
                    .children(time.map(|time| {
                        div()
                            .flex_none()
                            .text_color(color(palette.text_muted))
                            .child(SharedString::from(time))
                    }))
                    .children(line.level.clone().map(|level| {
                        div()
                            .flex_none()
                            .min_w(letter * 5.)
                            .when_some(strong, |this, strong| this.text_color(strong))
                            .child(level)
                    }))
                    .child(
                        div()
                            .flex_1()
                            .min_w_0()
                            .when_some(strong.filter(|_| !has_level), |this, strong| {
                                this.text_color(strong)
                            })
                            .child(StyledText::new(line.text.clone()).with_highlights(marks)),
                    )
                    .into_any_element()
            },
        );

        let area = rows_area(&self.id, count, Some(max_height), render, window, cx);
        if follow {
            scroller.to_end();
        }
        let radius = if framed { metrics.radius_lg } else { 0. };
        let ring = inner_ring(&self.id, radius, &theme, window, cx);
        let announce = self.announce;
        let frame = div()
            .id(self.id.clone())
            .role(Role::Log)
            .aria_label(self.label)
            .a11y_synthetic_children(move |node| {
                node.parent_node()
                    .set_live(if announce { Live::Polite } else { Live::Off });
            });
        keyboard_scroll(frame, &self.id, scroller, window, cx)
            .relative()
            .flex()
            .flex_col()
            .w_full()
            .min_h_0()
            .map(|this| {
                if lazy {
                    this.h(max_height)
                } else {
                    this.max_h(max_height)
                }
            })
            .py(length(metrics.space_2))
            .bg(color(palette.surface))
            .when(framed, |this| {
                this.border(px(1.))
                    .border_color(color(palette.border))
                    .rounded(length(radius))
            })
            .font_family(font)
            .text_size(size)
            .line_height(relative(metrics.line_height_normal))
            .child(area)
            .children(ring)
    }
}
