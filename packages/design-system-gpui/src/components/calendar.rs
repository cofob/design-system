use std::rc::Rc;

use gpui::{
    AnyElement, App, Context, CursorStyle, ElementId, FocusHandle, FontWeight,
    InteractiveElement as _, IntoElement, KeyDownEvent, ParentElement as _, RenderOnce, Role,
    SharedString, StatefulInteractiveElement as _, Styled as _, Window, accesskit::Live, div,
    prelude::FluentBuilder as _, px, relative,
};
use gpui_kit::base::A11yDisabledExt as _;
use jiff::{
    ToSpan as _, ZonedDateTime,
    civil::{Date, Weekday},
};

use crate::{
    ButtonVariant, Icon, IconButton, IconButtonSize,
    components::value::value,
    focus_ring::{focus_ring, focus_visible},
    icons,
    theme::{Theme, color, length, tabular_numbers},
    tokens::{FONT_WEIGHT_MEDIUM, FONT_WEIGHT_SEMIBOLD},
};

/// The texts of a [`Calendar`].
#[derive(Clone, Copy, Debug)]
pub struct CalendarLabels {
    pub previous_month: &'static str,
    pub next_month: &'static str,
    /// The first one is Monday.
    pub weekdays: [&'static str; 7],
    /// The month above the days, from its first day.
    pub title: fn(Date) -> String,
    /// The complete date for screen readers.
    pub day: fn(Date) -> String,
}

impl Default for CalendarLabels {
    fn default() -> Self {
        Self {
            previous_month: "Previous month",
            next_month: "Next month",
            weekdays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
            title: |month| month.strftime("%B %Y").to_string(),
            day: |date| date.strftime("%A, %B %-d, %Y").to_string(),
        }
    }
}

/// The date that a key moves to, without limits.
pub(crate) fn moved(date: Date, key: &str, year: bool, first_day: Weekday) -> Option<Date> {
    let weekday = i64::from(date.weekday().since(first_day));
    Some(date.saturating_add(match key {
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
        _ => return None,
    }))
}

type DateHandler = Rc<dyn Fn(Date, &mut Window, &mut App)>;
type RenderDay = Rc<dyn Fn(Date, &mut Window, &mut App) -> Option<AnyElement>>;

/// One month with content for each day. Use a [`crate::DateField`] to enter a date in a form.
#[derive(IntoElement)]
pub struct Calendar {
    id: ElementId,
    value: Option<Option<Date>>,
    default_value: Option<Date>,
    on_value_change: Option<DateHandler>,
    month: Option<Date>,
    default_month: Option<Date>,
    on_month_change: Option<DateHandler>,
    limits: (Option<Date>, Option<Date>),
    is_date_disabled: Option<Rc<dyn Fn(Date) -> bool>>,
    today: Option<Date>,
    render_day: Option<RenderDay>,
    first_day_of_week: Weekday,
    labels: CalendarLabels,
}

impl Calendar {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            value: None,
            default_value: None,
            on_value_change: None,
            month: None,
            default_month: None,
            on_month_change: None,
            limits: (None, None),
            is_date_disabled: None,
            today: None,
            render_day: None,
            first_day_of_week: Weekday::Monday,
            labels: CalendarLabels::default(),
        }
    }

    /// Sets the selected day from outside. Update it in [`Calendar::on_value_change`].
    pub fn value(mut self, value: impl Into<Option<Date>>) -> Self {
        self.value = Some(value.into());
        self
    }

    /// The first selected day, when the calendar keeps it.
    pub fn default_value(mut self, value: Date) -> Self {
        self.default_value = Some(value);
        self
    }

    pub fn on_value_change(
        mut self,
        handler: impl Fn(Date, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_value_change = Some(Rc::new(handler));
        self
    }

    /// Sets the visible month from outside with one of its days. Update it in [`Calendar::on_month_change`].
    pub fn month(mut self, month: Date) -> Self {
        self.month = Some(month);
        self
    }

    /// The first visible month, when the calendar keeps it. The default is the month of the selected day or of today.
    pub fn default_month(mut self, month: Date) -> Self {
        self.default_month = Some(month);
        self
    }

    /// Receives the first day of the new month.
    pub fn on_month_change(
        mut self,
        handler: impl Fn(Date, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_month_change = Some(Rc::new(handler));
        self
    }

    /// The first day that can be selected.
    pub fn min(mut self, min: Date) -> Self {
        self.limits.0 = Some(min);
        self
    }

    /// The last day that can be selected.
    pub fn max(mut self, max: Date) -> Self {
        self.limits.1 = Some(max);
        self
    }

    /// The function returns `true` for a day that cannot be selected.
    pub fn is_date_disabled(mut self, is_disabled: impl Fn(Date) -> bool + 'static) -> Self {
        self.is_date_disabled = Some(Rc::new(is_disabled));
        self
    }

    /// The day to mark as today.
    pub fn today(mut self, today: Date) -> Self {
        self.today = Some(today);
        self
    }

    /// The content of a day, below its number. Every day then has more space.
    pub fn render_day<E: IntoElement>(
        mut self,
        render: impl Fn(Date, &mut Window, &mut App) -> Option<E> + 'static,
    ) -> Self {
        self.render_day = Some(Rc::new(move |date, window, cx| {
            render(date, window, cx).map(IntoElement::into_any_element)
        }));
        self
    }

    /// The default is Monday.
    pub fn first_day_of_week(mut self, day: Weekday) -> Self {
        self.first_day_of_week = day;
        self
    }

    pub fn labels(mut self, labels: CalendarLabels) -> Self {
        self.labels = labels;
        self
    }
}

struct Days {
    focus: FocusHandle,
    /// The day that had the focus last.
    focused: Option<Date>,
}

impl Days {
    fn new(cx: &mut Context<Self>) -> Self {
        Self {
            focus: cx.focus_handle().tab_stop(true),
            focused: None,
        }
    }
}

fn limit(date: Date, (min, max): (Option<Date>, Option<Date>)) -> Date {
    let date = max.map_or(date, |max| date.min(max));
    min.map_or(date, |min| date.max(min))
}

const WIDTH: f32 = 320.;
const CONTENT_HEIGHT: f32 = 72.;

impl RenderOnce for Calendar {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let (limits, today) = (self.limits, self.today);
        let days = window.use_keyed_state((self.id.clone(), "days"), cx, |_, cx| Days::new(cx));
        let (focus, focused) = (days.read(cx).focus.clone(), days.read(cx).focused);
        let ring = focus_visible(&focus, window);
        let default_value = self.default_value;
        let (selected, set_value) = value(&self.id, self.value, || default_value, window, cx);
        let month_id = ElementId::from((self.id.clone(), "month"));
        let default_month = self.default_month;
        let (month, set_month) = value(
            &month_id,
            self.month,
            || {
                default_month.or(selected).unwrap_or_else(|| {
                    limit(today.unwrap_or_else(|| ZonedDateTime::now().date()), limits)
                })
            },
            window,
            cx,
        );
        let month = month.first_of_month();
        let tab_stop = [focused, selected, today]
            .into_iter()
            .flatten()
            .find(|date| date.first_of_month() == month)
            .unwrap_or_else(|| limit(month, limits));

        let on_month_change = self.on_month_change;
        let show = Rc::new(move |next: Date, window: &mut Window, cx: &mut App| {
            if next.first_of_month() != month {
                set_month(next.first_of_month(), cx);
                if let Some(on_month_change) = &on_month_change {
                    on_month_change(next.first_of_month(), window, cx);
                }
            }
        });
        let labels = self.labels;
        let title = SharedString::from((labels.title)(month));
        let arrow =
            |id: &'static str, label: &'static str, icon, months: i64, end: Option<Date>| {
                let target = month.checked_add(months.months()).ok().filter(|target| {
                    end.is_none_or(|end| match months {
                        ..0 => *target >= end.first_of_month(),
                        _ => *target <= end,
                    })
                });
                let show = show.clone();
                IconButton::new((self.id.clone(), id), label)
                    .content(Icon::new(icon).size(10.))
                    .variant(ButtonVariant::Ghost)
                    .size(IconButtonSize::Sm)
                    .disabled(target.is_none())
                    .on_click(move |_, window, cx| {
                        if let Some(target) = target {
                            show(target, window, cx);
                        }
                    })
            };
        let header = div()
            .flex()
            .items_center()
            .gap(length(metrics.space_1))
            .child(
                div()
                    .id("title")
                    .role(Role::Label)
                    .aria_value(title.clone())
                    .a11y_synthetic_children(|node| node.parent_node().set_live(Live::Polite))
                    .flex_1()
                    .min_w_0()
                    .pl(length(metrics.space_2))
                    .line_height(relative(metrics.line_height_snug))
                    .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                    .text_color(color(palette.text_strong))
                    .child(gpui::Text::new_inaccessible(title.clone())),
            )
            .child(arrow(
                "previous",
                labels.previous_month,
                icons::CHEVRON_LEFT,
                -1,
                limits.0,
            ))
            .child(arrow(
                "next",
                labels.next_month,
                icons::CHEVRON_RIGHT,
                1,
                limits.1,
            ));

        let render_day = self.render_day;
        let first_day = self.first_day_of_week;
        let (padding, gap) = (metrics.space_1_5, metrics.space_1);
        let weekdays = (0..7).map(|index| {
            let weekday = first_day.wrapping_add(index).to_monday_zero_offset() as usize;
            div()
                .flex_1()
                .min_w_0()
                .overflow_hidden()
                .whitespace_nowrap()
                .py(length(gap))
                .map(|this| {
                    if render_day.is_some() {
                        this.pl(length(padding))
                    } else {
                        this.text_center()
                    }
                })
                .child(labels.weekdays[weekday])
        });
        let weekdays = div()
            .flex()
            .text_size(theme.font_size(metrics.font_xs, window))
            .font_weight(FontWeight(FONT_WEIGHT_MEDIUM))
            .text_color(color(palette.text_muted))
            .children(weekdays);

        let start = month.saturating_sub(i64::from(month.weekday().since(first_day)).days());
        let last = month.last_of_month();
        let mut weeks: Vec<AnyElement> = Vec::new();
        let mut date = start;
        while date <= last {
            let mut cells: Vec<AnyElement> = Vec::new();
            for _ in 0..7 {
                let current = date;
                date = date.saturating_add(1.day());
                let cell = div().flex_1().flex().min_w_0().p(px(1.));
                if current.first_of_month() != month {
                    cells.push(cell.into_any_element());
                    continue;
                }
                let disabled = limit(current, limits) != current
                    || self
                        .is_date_disabled
                        .as_ref()
                        .is_some_and(|test| test(current));
                let is_selected = selected == Some(current);
                let is_today = today == Some(current);
                let content = render_day
                    .as_ref()
                    .and_then(|render| render(current, window, cx));
                let accent = color(palette.accent);
                let number = div()
                    .whitespace_nowrap()
                    .when(is_today, |this| {
                        this.font_weight(FontWeight::BOLD)
                            .underline()
                            .text_decoration_2()
                    })
                    .child(gpui::Text::new_inaccessible(
                        current.day().to_string().into(),
                    ));
                let day = div()
                    .id(("day", current.day().unsigned_abs() as usize))
                    .role(Role::Button)
                    .aria_label((labels.day)(current))
                    .aria_selected(is_selected)
                    .when(current == tab_stop, |this| this.track_focus(&focus))
                    .flex()
                    .flex_col()
                    .size_full()
                    .border_1()
                    .border_color(accent.opacity(0.))
                    .rounded(length(metrics.radius_md))
                    .text_color(color(if disabled {
                        palette.text_muted
                    } else {
                        palette.text_strong
                    }))
                    .map(|this| {
                        if render_day.is_some() {
                            this.min_h(length(CONTENT_HEIGHT * metrics.density_scale))
                                .gap(length(gap))
                                .p(length(padding))
                        } else {
                            this.min_h(length(metrics.control_height_md))
                                .items_center()
                                .justify_center()
                        }
                    })
                    .when(content.is_some() && !disabled, |this| {
                        this.bg(color(palette.surface_muted))
                    })
                    .when(!disabled, |this| {
                        this.cursor(CursorStyle::PointingHand)
                            .hover(|style| style.bg(color(palette.accent_soft)))
                    })
                    .when(is_selected, |this| {
                        this.border_2()
                            .m(px(0.))
                            .border_color(accent)
                            .bg(color(palette.accent_soft))
                            .text_color(accent)
                            .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                    })
                    .child(number)
                    .children(content.map(|content| {
                        div()
                            .min_w_0()
                            .text_size(theme.font_size(metrics.font_xs, window))
                            .when(!disabled, |this| this.text_color(color(palette.text)))
                            .child(content)
                    }))
                    .on_click({
                        let (days, set_value) = (days.clone(), set_value.clone());
                        let on_value_change = self.on_value_change.clone();
                        move |_, window, cx| {
                            days.update(cx, |days, cx| {
                                days.focused = Some(current);
                                days.focus.focus(window, cx);
                                cx.notify();
                            });
                            if disabled || is_selected {
                                return;
                            }
                            set_value(Some(current), cx);
                            if let Some(on_value_change) = &on_value_change {
                                on_value_change(current, window, cx);
                            }
                        }
                    });
                let day = day.a11y_disabled(disabled);
                let ring = ring && current == tab_stop;
                let day = focus_ring(day, ring, length(metrics.radius_md), &theme);
                cells.push(cell.child(day).into_any_element());
            }
            weeks.push(div().flex().children(cells).into_any_element());
        }
        let grid = div()
            .id((self.id.clone(), "grid"))
            .role(Role::Grid)
            .aria_label(title)
            .text_size(theme.font_size(metrics.font_sm, window))
            .line_height(relative(metrics.line_height_snug))
            .font_features(tabular_numbers())
            .child(weekdays)
            .children(weeks)
            .on_key_down(move |event: &KeyDownEvent, window, cx| {
                let modifiers = event.keystroke.modifiers;
                if modifiers.control || modifiers.alt || modifiers.platform {
                    return;
                }
                if !focus.is_focused(window) {
                    return;
                }
                let key = event.keystroke.key.as_str();
                if let Some(next) = moved(tab_stop, key, modifiers.shift, first_day) {
                    cx.stop_propagation();
                    let next = limit(next, limits);
                    days.update(cx, |days, cx| {
                        days.focused = Some(next);
                        cx.notify();
                    });
                    show(next, window, cx);
                }
            });
        div()
            .id(self.id)
            .flex()
            .flex_col()
            .w_full()
            .when(render_day.is_none(), |this| {
                this.max_w(length(WIDTH * metrics.density_scale))
            })
            .gap(length(metrics.space_2))
            .child(header)
            .child(grid)
    }
}
