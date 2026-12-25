use cofob_design_system::{Gap, NumberFormat, NumberStyle, Stack, Text, format_number};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let views = NumberFormat {
        compact: true,
        ..Default::default()
    };
    let uptime = NumberFormat {
        style: NumberStyle::Percent,
        minimum_fraction_digits: Some(2),
        ..Default::default()
    };
    let price = NumberFormat {
        style: NumberStyle::Currency("EUR"),
        ..Default::default()
    };
    let formats = Stack::new()
        .gap(Gap::Sm)
        .child(Text::new(format!(
            "Views: {}",
            format_number(1_284_300., views)
        )))
        .child(Text::new(format!(
            "Uptime: {}",
            format_number(0.9997, uptime)
        )))
        .child(Text::new(format!("Price: {}", format_number(12.5, price))));

    page(window, cx)
        .child(example(
            "Basic",
            Text::new(format_number(1_284_300., NumberFormat::default())),
        ))
        .child(example("Format", formats))
}
