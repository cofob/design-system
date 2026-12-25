use cofob_design_system::{Button, Calendar, CalendarLabels, Stack, Text};
use gpui::{
    AnyView, App, AppContext as _, Context, IntoElement, ParentElement as _, Render, Window,
};
use jiff::civil::{Date, Weekday, date};

use crate::example::{example, page, wide_example};

const TODAY: Date = date(2026, 7, 14);

struct CalendarPage {
    value: Date,
    month: Date,
}

pub fn open(_: &mut Window, cx: &mut App) -> AnyView {
    cx.new(|_| CalendarPage {
        value: TODAY,
        month: TODAY.first_of_month(),
    })
    .into()
}

fn portuguese() -> CalendarLabels {
    fn month(date: Date) -> &'static str {
        [
            "janeiro",
            "fevereiro",
            "março",
            "abril",
            "maio",
            "junho",
            "julho",
            "agosto",
            "setembro",
            "outubro",
            "novembro",
            "dezembro",
        ][usize::from(date.month().unsigned_abs()) - 1]
    }
    CalendarLabels {
        previous_month: "Mês anterior",
        next_month: "Próximo mês",
        weekdays: ["seg.", "ter.", "qua.", "qui.", "sex.", "sáb.", "dom."],
        title: |date| format!("{} de {}", month(date), date.year()),
        day: |date| format!("{} de {} de {}", date.day(), month(date), date.year()),
    }
}

impl Render for CalendarPage {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let time = |day: Date| match (day.month(), day.day()) {
            (7, 2) => Some("3 h 20 min"),
            (7, 9) => Some("5 h 05 min"),
            (7, 14) => Some("1 h 45 min"),
            (7, 21) => Some("4 h 10 min"),
            _ => None,
        };
        let is_weekend = |day: Date| matches!(day.weekday(), Weekday::Saturday | Weekday::Sunday);
        page(window, cx)
            .child(example(
                "Basic",
                Calendar::new("basic").default_value(TODAY),
            ))
            .child(wide_example(
                "Content of days",
                Calendar::new("content")
                    .default_month(TODAY)
                    .today(date(2026, 7, 15))
                    .render_day(move |day, _, _| time(day)),
            ))
            .child(example(
                "Limits and disabled days",
                Calendar::new("limits")
                    .min(date(2026, 7, 6))
                    .max(date(2026, 8, 14))
                    .today(date(2026, 7, 6))
                    .is_date_disabled(is_weekend),
            ))
            .child(wide_example(
                "Controlled",
                Stack::new()
                    .child(
                        Calendar::new("controlled")
                            .value(self.value)
                            .on_value_change(cx.processor(|page, value, _, cx| {
                                page.value = value;
                                cx.notify();
                            }))
                            .month(self.month)
                            .on_month_change(cx.processor(|page, month, _, cx| {
                                page.month = month;
                                cx.notify();
                            })),
                    )
                    .child(Text::new(format!(
                        "Day {}, month {}",
                        self.value,
                        self.month.strftime("%Y-%m")
                    )))
                    .child(Button::new("reset", "Show 14 July").on_click(cx.listener(
                        |page, _, _, cx| {
                            page.value = TODAY;
                            page.month = TODAY.first_of_month();
                            cx.notify();
                        },
                    ))),
            ))
            .child(example(
                "Locale",
                Calendar::new("locale")
                    .first_day_of_week(Weekday::Sunday)
                    .labels(portuguese())
                    .default_month(TODAY),
            ))
    }
}
