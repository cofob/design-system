use cofob_design_system::{ByteUnits, Gap, Stack, Text, format_bytes};
use gpui::{App, Div, ParentElement as _, Window};

use crate::example::{example, page};

pub fn examples(window: &mut Window, cx: &mut App) -> Div {
    let size = 1_536_000.;
    let decimal = format_bytes(size, ByteUnits::Decimal);
    let binary = format_bytes(size, ByteUnits::Binary);
    let units = Stack::new()
        .gap(Gap::Sm)
        .child(Text::new(format!("Decimal: {decimal}")))
        .child(Text::new(format!("Binary: {binary}")));

    page(window, cx)
        .child(example("Basic", Text::new(decimal)))
        .child(example("Units", units))
}
