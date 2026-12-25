//! The month of a date field.

use gpui::{
    App, AppContext as _, Context, CursorStyle, Entity, FocusHandle, Focusable, FontWeight,
    InteractiveElement as _, IntoElement, KeyDownEvent, ParentElement as _, Role, SharedString,
    StatefulInteractiveElement as _, Styled as _, Subscription, Window, div,
    prelude::FluentBuilder as _,
};
use gpui_kit::base::{
    Calendar, CalendarEvent, CalendarItem, CalendarItemKind, CalendarItemState, CalendarState,
    Date as Selection, Matcher,
};
use jiff::{
    ToSpan as _, ZonedDateTime,
    civil::{Date, Weekday},
};

use crate::{
    DateFieldLabels, Icon,
    focus_ring::{focus_ring, focus_visible},
    icons,
    theme::{Theme, color, length},
    tokens::{FONT_WEIGHT_MEDIUM, FONT_WEIGHT_SEMIBOLD},
};

const FIRST_DAY: Weekday = Weekday::Monday;
const DAY_WIDTH: f32 = 40.;

type DateHandler = Box<dyn Fn(Date, &mut Window, &mut App)>;

pub(crate) struct Month {
    calendar: Entity<CalendarState>,
    focus: FocusHandle,
    limits: (Option<Date>, Option<Date>),
    chosen: Option<DateHandler>,
    _events: Subscription,
}

impl Month {
    pub(crate) fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        let calendar = cx.new(|cx| CalendarState::new(window, cx).year_range((1900, 2100)));
        let events = cx.subscribe_in(&calendar, window, |state, _, event, window, cx| {
            let CalendarEvent::Selected(date) = event;
            if let (Some(date), Some(chosen)) = (date.start(), state.chosen.take()) {
                chosen(date, window, cx);
            }
        });
        Self {
            calendar,
            focus: cx.focus_handle().tab_stop(true),
            limits: (None, None),
            chosen: None,
            _events: events,
        }
    }

    /// Shows the month of the date. Without a date, the keyboard starts at today.
    pub(crate) fn show(
        &mut self,
        date: Option<Date>,
        limits: (Option<Date>, Option<Date>),
        chosen: impl Fn(Date, &mut Window, &mut App) + 'static,
        window: &mut Window,
        cx: &mut Context<Self>,
    ) {
        self.limits = limits;
        self.chosen = Some(Box::new(chosen));
        let date = self.limit(date.unwrap_or_else(|| ZonedDateTime::now().date()));
        self.calendar.update(cx, |calendar, cx| {
            calendar.set_disabled_matcher(Matcher::interval(limits.0, limits.1), window, cx);
            calendar.set_date(Selection::Single(Some(date)), window, cx);
        });
    }

    fn limit(&self, date: Date) -> Date {
        let (min, max) = self.limits;
        let date = max.map_or(date, |max| date.min(max));
        min.map_or(date, |min| date.max(min))
    }

    /// Moves the selection, or chooses it. The keys of gpui-base do not show the day that they reach.
    fn press(
        &mut self,
        key: &str,
        year: bool,
        window: &mut Window,
        cx: &mut Context<Self>,
    ) -> bool {
        let calendar = self.calendar.read(cx);
        let Some(date) = calendar.date().start().filter(|_| calendar.view().is_day()) else {
            return false;
        };
        if matches!(key, "enter" | "space") {
            self.calendar
                .update(cx, |calendar, cx| calendar.activate_date(date, cx));
            return true;
        }
        let weekday = i64::from(date.weekday().since(FIRST_DAY));
        let span = match key {
            "left" => (-1).days(),
            "right" => 1.day(),
            "up" => (-7).days(),
            "down" => 7.days(),
            "home" => (-weekday).days(),
            "end" => (6 - weekday).days(),
            "pageup" if year => (-1).years(),
            "pagedown" if year => 1.year(),
            "pageup" => (-1).months(),
            "pagedown" => 1.month(),
            _ => return false,
        };
        let date = self.limit(date.saturating_add(span));
        self.calendar.update(cx, |calendar, cx| {
            calendar.set_date(Selection::Single(Some(date)), window, cx);
        });
        true
    }
}

impl Focusable for Month {
    fn focus_handle(&self, _: &App) -> FocusHandle {
        self.focus.clone()
    }
}

pub(crate) fn month(
    state: &Entity<Month>,
    labels: DateFieldLabels,
    window: &mut Window,
    cx: &mut App,
) -> impl IntoElement + use<> {
    let theme = Theme::current(window, cx);
    let metrics = theme.metrics;
    let focus = state.focus_handle(cx);
    let ring = focus_visible(&focus, window);
    let calendar = Calendar::new("month", &state.read(cx).calendar.clone())
        .first_day_of_week(FIRST_DAY)
        .label(move |kind, value| text(kind, value, &labels))
        .item(move |item, state, _, _| cell(item, state, ring, labels, &theme))
        .gap(length(metrics.space_2))
        .w(length(7. * DAY_WIDTH * metrics.density_scale));
    div()
        .id("calendar")
        .role(Role::Grid)
        .aria_label(labels.calendar)
        .track_focus(&focus)
        // A click on the calendar keeps the focus here.
        .capture_any_mouse_down(|_, window, _| window.prevent_default())
        .on_key_down({
            let state = state.clone();
            move |event: &KeyDownEvent, window, cx| {
                let keystroke = &event.keystroke;
                let modifiers = keystroke.modifiers;
                if modifiers.control || modifiers.alt || modifiers.platform {
                    return;
                }
                let used = state.update(cx, |state, cx| {
                    state.press(&keystroke.key, modifiers.shift, window, cx)
                });
                if used {
                    cx.stop_propagation();
                }
            }
        })
        .child(calendar)
}

fn text(kind: CalendarItemKind, value: i32, labels: &DateFieldLabels) -> SharedString {
    let index = usize::try_from(value).unwrap_or_default();
    match kind {
        CalendarItemKind::Previous => labels.previous.into(),
        CalendarItemKind::Next => labels.next.into(),
        CalendarItemKind::MonthToggle | CalendarItemKind::Month => {
            labels.months[index.saturating_sub(1).min(11)].into()
        }
        // The calendar starts the week with Sunday, and the labels start it with Monday.
        CalendarItemKind::Weekday => labels.weekdays[(index + 6) % 7].into(),
        _ => value.to_string().into(),
    }
}

fn cell(
    item: CalendarItem,
    state: CalendarItemState,
    ring: bool,
    labels: DateFieldLabels,
    theme: &Theme,
) -> gpui::AnyElement {
    let (palette, metrics) = (theme.palette, theme.metrics);
    let radius = length(metrics.radius_md);
    let disabled = state.is_disabled();
    let kind = state.kind();
    let height = match kind {
        CalendarItemKind::Weekday => 24. * metrics.density_scale,
        _ => metrics.control_height_md,
    };
    let selected = state.is_active();
    let mut item = item
        .flex()
        .items_center()
        .justify_center()
        .h(length(height))
        .border_1()
        .border_color(color(palette.accent).opacity(0.))
        .rounded(radius)
        .text_size(length(metrics.font_sm.large))
        .text_color(color(if state.is_muted() {
            palette.text_muted
        } else {
            palette.text_strong
        }));
    if kind == CalendarItemKind::Weekday {
        return item
            .w(length(DAY_WIDTH * metrics.density_scale))
            .text_size(length(metrics.font_xs.large))
            .font_weight(FontWeight(FONT_WEIGHT_MEDIUM))
            .into_any_element();
    }
    item = match kind {
        CalendarItemKind::Previous | CalendarItemKind::Next => {
            let icon = if kind == CalendarItemKind::Next {
                icons::CHEVRON_RIGHT
            } else {
                icons::CHEVRON_LEFT
            };
            item.clear_children()
                .w(length(height))
                .text_color(color(palette.text_muted))
                .child(Icon::new(icon).size(10.))
        }
        CalendarItemKind::MonthToggle | CalendarItemKind::YearToggle => item
            .px(length(metrics.space_2))
            .text_size(length(metrics.font_md.large))
            .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD)),
        CalendarItemKind::Day => item.when(state.is_today(), |this| {
            this.font_weight(FontWeight::BOLD)
                .underline()
                .text_decoration_2()
                .aria_description(SharedString::from(labels.today))
        }),
        _ => item,
    };
    let shows_view = matches!(
        kind,
        CalendarItemKind::MonthToggle | CalendarItemKind::YearToggle
    );
    item = item
        .role(Role::Button)
        .cursor(if disabled {
            CursorStyle::OperationNotAllowed
        } else {
            CursorStyle::PointingHand
        })
        .when(!disabled, |this| {
            this.hover(|style| style.bg(color(palette.accent_soft)))
        })
        .when(selected, |this| {
            this.text_color(color(palette.accent))
                .when(!shows_view, |this| {
                    this.aria_selected(true)
                        .aria_active_descendant()
                        .border_color(color(palette.accent))
                        .bg(color(palette.accent_soft))
                        .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                })
        });
    if kind == CalendarItemKind::Day {
        // The ring keeps the width of the column.
        div()
            .w(length(DAY_WIDTH * metrics.density_scale))
            .p(length(1.))
            .child(focus_ring(item.w_full(), ring && selected, radius, theme))
            .into_any_element()
    } else {
        item.into_any_element()
    }
}
