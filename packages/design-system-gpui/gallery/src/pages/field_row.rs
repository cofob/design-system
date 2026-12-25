use cofob_design_system::{ButtonVariant, FieldLayout, FieldRow, Icon, IconButton, TextField};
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
            "In a field layout",
            FieldLayout::new("layout")
                .child(TextField::new(&folder).label("Folder"))
                .child(
                    FieldRow::new("position", "Position")
                        .child(TextField::new(&x).accessibility_label("Position X"))
                        .child(TextField::new(&y).accessibility_label("Position Y"))
                        .child(TextField::new(&z).accessibility_label("Position Z")),
                ),
        ))
}
