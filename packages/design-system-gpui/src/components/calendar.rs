//! The month of a date field.

use std::cell::Cell;

use gpui::{
    AnyElement, App, AppContext as _, Context, CursorStyle, Entity, FocusHandle, Focusable,
    FontWeight, InteractiveElement as _, IntoElement, KeyDownEvent, ParentElement as _, Role,
    SharedString, StatefulInteractiveElement as _, Styled as _, Subscription, Window, div,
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
    focus_ring::{FocusRing, focus_ring, focus_visible},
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
    /// The day that the keyboard reached. The selection changes only when the person confirms it.
    cursor: Date,
    /// The buttons above the days, and the months or the years.
    buttons: Vec<FocusHandle>,
    _events: Subscription,
}

/// The number of the buttons above the days.
const HEADER: usize = 4;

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
            cursor: ZonedDateTime::now().date(),
            buttons: Vec::new(),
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
        self.cursor = self.limit(date.unwrap_or_else(|| ZonedDateTime::now().date()));
        self.calendar.update(cx, |calendar, cx| {
            calendar.set_disabled_matcher(Matcher::interval(limits.0, limits.1), window, cx);
            calendar.set_date(Selection::Single(date), window, cx);
        });
        self.show_cursor(cx);
    }

    fn show_cursor(&mut self, cx: &mut Context<Self>) {
        let date = self.cursor;
        self.calendar.update(cx, |calendar, cx| {
            calendar.select_year(date.year().into());
            calendar.select_month(date.month().unsigned_abs());
            cx.notify();
        });
        cx.notify();
    }

    /// The first day of the month that is visible.
    fn first(&self, cx: &App) -> Date {
        let calendar = self.calendar.read(cx);
        let year = i16::try_from(calendar.current_year()).unwrap_or_default();
        let month = i8::try_from(calendar.current_month()).unwrap_or(1);
        Date::new(year, month, 1).unwrap_or(self.cursor)
    }

    /// The day of the keyboard. The buttons above the days can show another month.
    fn day(&self, cx: &App) -> Date {
        let first = self.first(cx);
        if self.cursor.first_of_month() == first {
            return self.cursor;
        }
        let day = first.saturating_add((i64::from(self.cursor.day()) - 1).days());
        let day = day.min(first.last_of_month());
        let limited = self.limit(day);
        if limited.first_of_month() == first {
            limited
        } else {
            day
        }
    }

    fn button(&mut self, index: usize, cx: &mut Context<Self>) -> FocusHandle {
        while self.buttons.len() <= index {
            self.buttons.push(cx.focus_handle());
        }
        self.buttons[index].clone()
    }

    /// Chooses a month or a year with the keyboard. Its button disappears, so the focus goes to the days.
    fn choose(&mut self, index: usize, window: &mut Window, cx: &mut Context<Self>) {
        self.calendar.update(cx, |calendar, cx| {
            if calendar.view().is_month() {
                calendar.select_month(index as u8 + 1);
            } else if let Some(year) = calendar.years_on_page().get(index).copied() {
                calendar.select_year(year);
            }
            cx.notify();
        });
        self.focus.focus(window, cx);
        cx.notify();
    }

    fn limit(&self, date: Date) -> Date {
        let (min, max) = self.limits;
        let date = max.map_or(date, |max| date.min(max));
        min.map_or(date, |min| date.max(min))
    }

    /// Moves the day of the keyboard, or chooses it.
    fn press(&mut self, key: &str, year: bool, on_days: bool, cx: &mut Context<Self>) -> bool {
        if !self.calendar.read(cx).view().is_day() {
            return false;
        }
        let date = self.day(cx);
        if on_days && matches!(key, "enter" | "space") {
            self.calendar
                .update(cx, |calendar, cx| calendar.activate_date(date, cx));
            return true;
        }
        let weekday = i64::from(date.weekday().since(FIRST_DAY));
        let span = match key {
            "pageup" if year => (-1).years(),
            "pagedown" if year => 1.year(),
            "pageup" => (-1).months(),
            "pagedown" => 1.month(),
            _ if !on_days => return false,
            "left" => (-1).days(),
            "right" => 1.day(),
            "up" => (-7).days(),
            "down" => 7.days(),
            "home" => (-weekday).days(),
            "end" => (6 - weekday).days(),
            _ => return false,
        };
        self.cursor = self.limit(date.saturating_add(span));
        self.show_cursor(cx);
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
    let cursor = state.read(cx).day(cx);
    let first = state.read(cx).first(cx);
    // The calendar does not say which day or which button an item is, but it renders them in order.
    let next_day =
        Cell::new(first.saturating_sub(i64::from(first.weekday().since(FIRST_DAY)).days()));
    let next_button = Cell::new(0);
    let month = state.clone();
    let calendar = Calendar::new("month", &state.read(cx).calendar.clone())
        .first_day_of_week(FIRST_DAY)
        .label(move |kind, value| text(kind, value, &labels))
        .item(move |item, state, window, cx| match state.kind() {
            CalendarItemKind::Weekday => weekday(item, &theme),
            CalendarItemKind::Day => {
                let date = next_day.get();
                next_day.set(date.tomorrow().unwrap_or(date));
                day(item, state, date == cursor, ring, labels, &theme)
            }
            _ => {
                let index = next_button.replace(next_button.get() + 1);
                let focus = month.update(cx, |month, cx| month.button(index, cx));
                let button = button(item, state, &focus, &theme, window);
                let option = index.checked_sub(HEADER);
                let month = month.clone();
                div()
                    .on_key_down(move |event: &KeyDownEvent, window, cx| {
                        // Without this, the calendar uses Enter and Space for the days.
                        window.prevent_default();
                        if let Some(option) = option
                            && matches!(event.keystroke.key.as_str(), "enter" | "space")
                        {
                            cx.stop_propagation();
                            month.update(cx, |month, cx| month.choose(option, window, cx));
                        }
                    })
                    .child(button)
                    .into_any_element()
            }
        })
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
                let on_days = state.focus_handle(cx).is_focused(window);
                let used = state.update(cx, |state, cx| {
                    state.press(&keystroke.key, modifiers.shift, on_days, cx)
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

/// The parts that all items have.
fn item(item: CalendarItem, state: CalendarItemState, theme: &Theme) -> CalendarItem {
    let (palette, metrics) = (theme.palette, theme.metrics);
    item.flex()
        .items_center()
        .justify_center()
        .h(length(metrics.control_height_md))
        .border_1()
        .border_color(color(palette.accent).opacity(0.))
        .rounded(length(metrics.radius_md))
        .text_size(length(metrics.font_sm.large))
        .text_color(color(if state.is_muted() {
            palette.text_muted
        } else {
            palette.text_strong
        }))
        .role(Role::Button)
        .cursor(if state.is_disabled() {
            CursorStyle::OperationNotAllowed
        } else {
            CursorStyle::PointingHand
        })
        .when(!state.is_disabled(), |this| {
            this.hover(|style| style.bg(color(palette.accent_soft)))
        })
}

fn selected(item: CalendarItem, theme: &Theme) -> CalendarItem {
    let accent = color(theme.palette.accent);
    item.aria_selected(true)
        .text_color(accent)
        .border_color(accent)
        .bg(color(theme.palette.accent_soft))
        .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
}

fn weekday(item: CalendarItem, theme: &Theme) -> AnyElement {
    let (palette, metrics) = (theme.palette, theme.metrics);
    item.flex()
        .items_center()
        .justify_center()
        .w(length(DAY_WIDTH * metrics.density_scale))
        .h(length(24. * metrics.density_scale))
        .text_size(length(metrics.font_xs.large))
        .font_weight(FontWeight(FONT_WEIGHT_MEDIUM))
        .text_color(color(palette.text_muted))
        .into_any_element()
}

fn day(
    day: CalendarItem,
    state: CalendarItemState,
    at_cursor: bool,
    ring: bool,
    labels: DateFieldLabels,
    theme: &Theme,
) -> AnyElement {
    let metrics = theme.metrics;
    let day = item(day, state, theme)
        .w_full()
        .when(state.is_today(), |this| {
            this.font_weight(FontWeight::BOLD)
                .underline()
                .text_decoration_2()
                .aria_description(SharedString::from(labels.today))
        })
        .when(state.is_active(), |this| selected(this, theme))
        .when(at_cursor, |this| this.aria_active_descendant());
    // The ring keeps the width of the column.
    div()
        .w(length(DAY_WIDTH * metrics.density_scale))
        .p(length(1.))
        .child(focus_ring(
            day,
            ring && at_cursor,
            length(metrics.radius_md),
            theme,
        ))
        .into_any_element()
}

/// A button above the days, a month, or a year.
fn button(
    button: CalendarItem,
    state: CalendarItemState,
    focus: &FocusHandle,
    theme: &Theme,
    window: &Window,
) -> FocusRing {
    let (palette, metrics) = (theme.palette, theme.metrics);
    let icon = |button: CalendarItem, icon| {
        button
            .clear_children()
            .w(length(metrics.control_height_md))
            .text_color(color(palette.text_muted))
            .child(Icon::new(icon).size(10.))
    };
    let button = item(button, state, theme);
    let button = match state.kind() {
        CalendarItemKind::Previous => icon(button, icons::CHEVRON_LEFT),
        CalendarItemKind::Next => icon(button, icons::CHEVRON_RIGHT),
        CalendarItemKind::MonthToggle | CalendarItemKind::YearToggle => button
            .px(length(metrics.space_2))
            .text_size(length(metrics.font_md.large))
            .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
            .aria_expanded(state.is_active())
            .when(state.is_active(), |this| {
                this.text_color(color(palette.accent))
            }),
        _ => button.when(state.is_active(), |this| selected(this, theme)),
    };
    let button = button.track_focus(&focus.clone().tab_stop(!state.is_disabled()));
    let ring = focus_visible(focus, window);
    focus_ring(button, ring, length(metrics.radius_md), theme)
}
