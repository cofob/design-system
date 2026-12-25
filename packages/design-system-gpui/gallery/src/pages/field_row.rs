use cofob_design_system::{ButtonVariant, Checkbox, DateField, FieldLayout, NumberField, Stack, FieldRow, Icon, IconButton, TextField};
use gpui::{App, Div, ParentElement as _, Window};

use crate::{
    example::{page, text, wide_example},
    icons,
};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let seed = text("seed", "4821", window, cx);
    let folder = text("folder", "Photos", window, cx);
    let x = text("x", "0", window, cx);
    let y = text("y", "1.5", window, cx);
    let z = text("z", "4", window, cx);

    page(window, cx)
        .child(wide_example(
            "Basic",
            FieldRow::new("size", "Size in centimeters")
                .child(
                    NumberField::new("width")
                        .accessibility_label("Width")
                        .default_value(80.),
                )
                .child(
                    NumberField::new("height")
                        .accessibility_label("Height")
                        .default_value(200.),
                ),
        ))
        .child(wide_example(
            "Button at the end",
            FieldRow::new("seed", "Seed")
                .action(
                    IconButton::new("new-seed", "New seed")
                        .icon(Icon::new(icons::ROTATE_CCW))
                        .variant(ButtonVariant::Ghost),
                )
                .child(TextField::new(&seed).accessibility_label("Seed")),
        ))
        .child(wide_example(
            "Hint and error",
            Stack::new()
                .child(
                    FieldRow::new("trip", "Trip")
                        .hint("First and last day.")
                        .child(day("first-day", "First day", "2026-08-01"))
                        .child(day("last-day", "Last day", "2026-08-09")),
                )
                .child(
                    FieldRow::new("stay", "Stay")
                        .error(Some("The last day is before the first day."))
                        .child(day("arrival", "Arrival", "2026-08-04"))
                        .child(day("departure", "Departure", "2026-08-02")),
                ),
        ))
        .child(wide_example(
            "In a field layout",
            FieldLayout::new("layout")
                .child(TextField::new(&folder).label("Folder"))
                .child(
                    FieldRow::new("position", "Position")
                        .child(TextField::new(&x).accessibility_label("Position X"))
                        .child(TextField::new(&y).accessibility_label("Position Y"))
                        .child(TextField::new(&z).accessibility_label("Position Z")),
                )
                .child(
                    FieldRow::new("access", "Access")
                        .child(Checkbox::new("read", "Read").default_checked(true))
                        .child(Checkbox::new("write", "Write")),
                ),
        ))
}

fn day(id: &'static str, name: &'static str, value: &'static str) -> DateField {
    DateField::new(id)
        .accessibility_label(name)
        .default_value(value)
}
